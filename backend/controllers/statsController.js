const Application = require('../models/Application');
const Testimonial = require('../models/Testimonial');
const FeedbackSubmission = require('../models/FeedbackSubmission');
const Settings = require('../models/Settings');
const VisitorLog = require('../models/VisitorLog');
const { sendTelegramAlert, escapeHtml } = require('../utils/telegramService');

// Active website visitors tracking (visitorId -> lastSeenMs)
const activeVisitors = new Map();
const recentAlertLock = new Map(); // Prevents simultaneous duplicate Telegram alerts
const VISITOR_TTL_MS = 90 * 1000; // 90 seconds active window
const VISIT_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours deduplication window (no repeat count/alert within 24h)

const pruneVisitors = () => {
    const cutoff = Date.now() - VISITOR_TTL_MS;
    for (const [sid, lastSeen] of activeVisitors.entries()) {
        if (lastSeen < cutoff) {
            activeVisitors.delete(sid);
        }
    }
};

// @desc   Record visitor presence heartbeat & log New/Repeat visitor with 24h deduplication
// @route  POST /api/stats/heartbeat
const recordHeartbeat = async (req, res) => {
    try {
        // Use visitorId (shared across tabs in the same browser) as the live presence key
        const visitorId = String(req.body?.visitorId || req.body?.sessionId || req.ip || 'anon').slice(0, 64);
        const pageUrl = String(req.body?.pageUrl || '/').slice(0, 200);
        const isHeartbeatOnly = Boolean(req.body?.isHeartbeatOnly);
        const now = Date.now();

        activeVisitors.set(visitorId, now);
        pruneVisitors();
        const liveCount = activeVisitors.size;

        // Synchronous lock to prevent parallel requests from sending duplicate alerts
        const lockedAt = recentAlertLock.get(visitorId) || 0;
        const isLocked = now - lockedAt < 30000;
        if (!isHeartbeatOnly && !isLocked) {
            recentAlertLock.set(visitorId, now);
        }

        let visitorDoc = await VisitorLog.findOne({ visitorId });
        let isRepeatVisitor = false;
        let shouldNotify = false;

        if (!visitorDoc) {
            try {
                visitorDoc = await VisitorLog.create({
                    visitorId,
                    isRepeat: false,
                    visitCount: 1,
                    lastPage: pageUrl,
                    firstVisitedAt: new Date(now),
                    lastSeenAt: new Date(now),
                    lastNotifiedAt: !isHeartbeatOnly ? new Date(now) : null,
                    userAgent: String(req.headers['user-agent'] || '').slice(0, 200)
                });
                shouldNotify = !isHeartbeatOnly && !isLocked;
            } catch (dupErr) {
                visitorDoc = await VisitorLog.findOne({ visitorId });
            }
        } else {
            const lastNotifiedMs = visitorDoc.lastNotifiedAt ? new Date(visitorDoc.lastNotifiedAt).getTime() : 0;
            const elapsedSinceNotify = now - lastNotifiedMs;

            // Only count as a new visit and send Telegram alert if 24 hours have passed
            if (!isHeartbeatOnly && !isLocked && (!lastNotifiedMs || elapsedSinceNotify >= VISIT_COOLDOWN_MS)) {
                visitorDoc.visitCount = (visitorDoc.visitCount || 1) + 1;
                visitorDoc.isRepeat = true;
                visitorDoc.lastNotifiedAt = new Date(now);
                shouldNotify = true;
            }
            isRepeatVisitor = visitorDoc.isRepeat || (visitorDoc.visitCount || 1) > 1;
            visitorDoc.lastPage = pageUrl;
            visitorDoc.lastSeenAt = new Date(now);
            await visitorDoc.save();
        }

        if (shouldNotify && visitorDoc) {
            const istTime = new Date(now).toLocaleTimeString('en-IN', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });
            const visitorBadge = isRepeatVisitor
                ? `🔄 <b>Repeat Visitor</b> (Visit #${visitorDoc.visitCount})`
                : `🆕 <b>New Visitor</b>`;
            const msg = [
                `👀 <b>Website Visitor Alert</b>`,
                `${visitorBadge}`,
                `📍 <b>Page:</b> <code>${escapeHtml(pageUrl)}</code>`,
                `👥 <b>Live Visitors Now:</b> ${liveCount}`,
                `🕒 <b>Time:</b> ${istTime} IST`
            ].join('\n');
            await sendTelegramAlert(msg);
        }

        res.json({
            success: true,
            activeVisitors: liveCount,
            isRepeat: isRepeatVisitor,
            visitCount: visitorDoc.visitCount
        });
    } catch (error) {
        res.json({ success: true, activeVisitors: activeVisitors.size });
    }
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

// @desc   Get live visitors & recent visitor journal for Admin Dashboard
// @route  GET /api/stats/visitors
// @access Private (Admin)
const getVisitorStats = async (req, res) => {
    try {
        pruneVisitors();
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const [todayCount, totalCount, recentVisitors] = await Promise.all([
            VisitorLog.countDocuments({ lastSeenAt: { $gte: startOfToday } }),
            VisitorLog.countDocuments(),
            VisitorLog.find({})
                .sort({ lastSeenAt: -1 })
                .limit(10)
                .select('visitorId isRepeat visitCount lastPage lastSeenAt firstVisitedAt')
        ]);

        res.json({
            success: true,
            data: {
                liveCount: activeVisitors.size,
                todayCount,
                totalCount,
                recentVisitors
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { recordHeartbeat, getPublicTrustStats, getVisitorStats };
