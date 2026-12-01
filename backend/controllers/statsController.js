const Application = require('../models/Application');
const Testimonial = require('../models/Testimonial');
const FeedbackSubmission = require('../models/FeedbackSubmission');
const Settings = require('../models/Settings');

// Active website visitors tracking (sessionId -> lastSeenMs)
const activeVisitors = new Map();
const VISITOR_TTL_MS = 90 * 1000; // 90 seconds active window

const pruneVisitors = () => {
    const cutoff = Date.now() - VISITOR_TTL_MS;
    for (const [sid, lastSeen] of activeVisitors.entries()) {
        if (lastSeen < cutoff) {
            activeVisitors.delete(sid);
        }
    }
};

// @desc   Record visitor presence heartbeat
// @route  POST /api/stats/heartbeat
const recordHeartbeat = (req, res) => {
    const sessionId = String(req.body?.sessionId || req.ip || 'anon').slice(0, 64);
    activeVisitors.set(sessionId, Date.now());
    pruneVisitors();
    res.json({ success: true, activeVisitors: activeVisitors.size });
};

// @desc   Get live dynamic public trust stats (with admin mode/customization)
// @route  GET /api/stats/public
const getPublicTrustStats = async (req, res) => {
    try {
        pruneVisitors();

        const [settingsDoc, applicationsCount, activeTestimonials, unlinkedFeedbacks] = await Promise.all([
            Settings.findOne(),
            Application.countDocuments(),
            Testimonial.find({ active: true }).select('rating'),
            FeedbackSubmission.find({ publishedTestimonialId: null }).select('rating')
        ]);

        const settings = settingsDoc || {};

        // Actual database metrics (avoiding double counting linked testimonial + feedback)
        const allRatings = [
            ...activeTestimonials.map(t => Number(t.rating) || 5),
            ...unlinkedFeedbacks.map(f => Number(f.rating) || 5)
        ];

        const actualRatingCount = allRatings.length;
        const actualAvgRating = actualRatingCount > 0
            ? Number((allRatings.reduce((sum, r) => sum + r, 0) / actualRatingCount).toFixed(1))
            : 5.0;

        const actualHappyCustomers = applicationsCount + activeTestimonials.length + unlinkedFeedbacks.length;
        const actualLiveReviews = activeTestimonials.length;
        const actualLiveVisitors = Math.max(1, activeVisitors.size);

        const mode = settings.footerStatsMode || 'live';
        const liveSource = settings.liveCountSource || 'visitors';
        const rawLiveBase = liveSource === 'reviews' ? actualLiveReviews : actualLiveVisitors;

        let displayHappyCustomers = actualHappyCustomers;
        let displayAvgRating = actualAvgRating;
        let displayLiveCount = rawLiveBase;

        if (mode === 'hybrid') {
            displayHappyCustomers = actualHappyCustomers + (Number(settings.happyCustomersBase) || 0);
            displayAvgRating = Number(settings.avgRatingCustom) > 0 ? Number(settings.avgRatingCustom) : actualAvgRating;
            displayLiveCount = rawLiveBase + (Number(settings.liveCountBase) || 0);
        } else if (mode === 'custom') {
            displayHappyCustomers = Number(settings.happyCustomersCustom) || actualHappyCustomers;
            displayAvgRating = Number(settings.avgRatingCustom) > 0 ? Number(settings.avgRatingCustom) : actualAvgRating;
            displayLiveCount = Number(settings.liveCountCustom) || rawLiveBase;
        }

        res.json({
            success: true,
            data: {
                enabled: settings.footerStatsEnabled !== false,
                mode,
                liveSource,
                display: {
                    happyCustomers: displayHappyCustomers,
                    happyCustomersVisible: settings.happyCustomersVisible !== false,
                    avgRating: Number(displayAvgRating.toFixed(1)),
                    avgRatingVisible: settings.avgRatingVisible !== false,
                    liveCount: displayLiveCount,
                    liveCountVisible: settings.liveCountVisible !== false
                },
                actual: {
                    happyCustomers: actualHappyCustomers,
                    applicationsCount,
                    activeReviewsCount: actualLiveReviews,
                    privateFeedbacksCount: unlinkedFeedbacks.length,
                    totalRatingsCount: actualRatingCount,
                    avgRating: actualAvgRating,
                    liveVisitors: actualLiveVisitors
                }
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = { recordHeartbeat, getPublicTrustStats };
