const FeedbackForm = require('../models/FeedbackForm');
const FeedbackLink = require('../models/FeedbackLink');
const FeedbackSubmission = require('../models/FeedbackSubmission');
const Testimonial = require('../models/Testimonial');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { sendTelegramAlert, escapeHtml, getAdminBaseUrl } = require('../utils/telegramService');

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/testimonials');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || '.jpg').toLowerCase();
        const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
        cb(null, `review-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            return cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
        }
        cb(null, true);
    }
});

const getOrCreateForm = async () => {
    let form = await FeedbackForm.findOne();
    if (!form) {
        form = await FeedbackForm.create({});
    }
    return form;
};

// @desc   Get public feedback form (optional token for personalized link)
// @route  GET /api/feedback/form/:token?
const getPublicFeedbackForm = async (req, res) => {
    try {
        const form = await getOrCreateForm();
        const token = req.params.token;
        let link = null;

        if (token) {
            link = await FeedbackLink.findOne({ token });
            if (!link || !link.active) {
                return res.status(404).json({
                    success: false,
                    message: 'This review link is inactive or expired.'
                });
            }
        }

        const questions = (link && Array.isArray(link.customQuestions) && link.customQuestions.length > 0)
            ? link.customQuestions
            : form.questions;

        res.json({
            success: true,
            data: {
                title: form.title,
                subtitle: form.subtitle,
                questions,
                allowPhotoUpload: form.allowPhotoUpload,
                askWebsitePermission: form.askWebsitePermission,
                link: link ? {
                    token: link.token,
                    label: link.label,
                    prefillName: link.prefillName || '',
                    prefillService: link.prefillService || ''
                } : null
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Submit public customer review
// @route  POST /api/feedback/submit
const submitFeedback = async (req, res) => {
    try {
        const form = await getOrCreateForm();
        const rawRating = Number(req.body.rating);
        if (!rawRating || rawRating < 1 || rawRating > 5) {
            return res.status(400).json({ success: false, message: 'Please provide a valid star rating (1 to 5).' });
        }

        const token = (req.body.token || '').trim();
        let link = null;
        if (token) {
            link = await FeedbackLink.findOne({ token, active: true });
        }

        let answers = [];
        if (req.body.answers) {
            try {
                const parsed = typeof req.body.answers === 'string'
                    ? JSON.parse(req.body.answers)
                    : req.body.answers;
                if (Array.isArray(parsed)) {
                    answers = parsed
                        .filter(a => a && a.label)
                        .map(a => ({
                            questionId: String(a.questionId || 'q'),
                            label: String(a.label).slice(0, 200),
                            answer: String(a.answer || '').trim().slice(0, 500)
                        }));
                }
            } catch {
                answers = [];
            }
        }

        const showOnWebsite = req.body.showOnWebsite === true || req.body.showOnWebsite === 'true';
        const customerName = String(req.body.customerName || link?.prefillName || 'Verified Customer').trim().slice(0, 80) || 'Verified Customer';
        const serviceAnswer = answers.find(a => a.questionId === 'service_used' && a.answer)?.answer || link?.prefillService || '';
        const customerRole = String(req.body.customerRole || serviceAnswer || 'Customer').trim().slice(0, 80) || 'Customer';
        const remark = String(req.body.remark || '').trim().slice(0, 600);

        let photoUrl = '';
        if (req.file) {
            try {
                const fileData = fs.readFileSync(req.file.path);
                photoUrl = `data:${req.file.mimetype || 'image/jpeg'};base64,${fileData.toString('base64')}`;
            } catch {
                photoUrl = `/uploads/testimonials/${req.file.filename}`;
            }
        } else if (typeof req.body.photoBase64 === 'string' && req.body.photoBase64.startsWith('data:image/')) {
            photoUrl = req.body.photoBase64;
        }

        let publishedTestimonialId = null;
        let status = 'private';

        if (showOnWebsite) {
            const shouldPublishNow = Boolean(form.autoPublishWebsiteReviews);
            const fallbackMsg = remark || answers.map(a => a.answer).filter(Boolean).join(' • ') || 'Great experience with Digital Cyber Cafe services!';
            const createdTestimonial = await Testimonial.create({
                name: customerName,
                role: customerRole,
                message: fallbackMsg,
                rating: rawRating,
                image: photoUrl,
                active: shouldPublishNow,
                order: 0
            });
            publishedTestimonialId = createdTestimonial._id;
            status = shouldPublishNow ? 'published' : 'pending';
        }

        const submission = await FeedbackSubmission.create({
            linkId: link ? link._id : null,
            linkToken: link ? link.token : 'direct',
            rating: rawRating,
            answers,
            showOnWebsite,
            customerName,
            customerRole,
            remark,
            photo: photoUrl,
            publishedTestimonialId,
            status
        });

        if (link) {
            await FeedbackLink.findByIdAndUpdate(link._id, { $inc: { submissionsCount: 1 } });
        }

        const stars = '⭐'.repeat(Math.max(1, Math.min(5, Number(rawRating) || 5)));
        const adminUrl = `${getAdminBaseUrl()}/admin/testimonials`;
        const reviewPreview = remark || answers.map(a => a.answer).filter(Boolean).join(' • ') || 'No remark';
        const alertText =
            `⭐ <b>नया Customer Review सबमिट हुआ!</b>\n\n` +
            `👤 <b>नाम:</b> ${escapeHtml(customerName)}\n` +
            `🌟 <b>Rating:</b> ${stars} (${rawRating}/5)\n` +
            `📌 <b>Status:</b> ${escapeHtml(status.toUpperCase())}\n` +
            `💬 <b>रिव्यू:</b> ${escapeHtml(String(reviewPreview).slice(0, 350))}\n\n` +
            `🔗 <a href="${adminUrl}">Admin Testimonials में देखें</a>`;
        await sendTelegramAlert(alertText);

        res.status(201).json({
            success: true,
            message: status === 'published'
                ? 'Thank you! Your review is now live on our website.'
                : 'Thank you for your valuable feedback!',
            data: {
                id: submission._id,
                status,
                showOnWebsite
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Admin overview (form config, links, submissions)
// @route  GET /api/feedback/admin/overview
const getAdminFeedbackOverview = async (req, res) => {
    try {
        const [form, links, submissions] = await Promise.all([
            getOrCreateForm(),
            FeedbackLink.find({}).sort({ createdAt: -1 }),
            FeedbackSubmission.find({}).sort({ createdAt: -1 }).limit(200)
        ]);
        res.json({
            success: true,
            data: { form, links, submissions }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Update global feedback form & questions
// @route  PUT /api/feedback/admin/form
const updateAdminFeedbackForm = async (req, res) => {
    try {
        const form = await getOrCreateForm();
        const { title, subtitle, questions, autoPublishWebsiteReviews, allowPhotoUpload, askWebsitePermission } = req.body;

        if (title !== undefined) form.title = String(title).trim() || form.title;
        if (subtitle !== undefined) form.subtitle = String(subtitle).trim();
        if (Array.isArray(questions)) {
            form.questions = questions
                .filter(q => q && String(q.label || '').trim())
                .map((q, idx) => ({
                    id: String(q.id || `q_${Date.now()}_${idx}`),
                    label: String(q.label).trim(),
                    type: ['chips', 'text', 'rating'].includes(q.type) ? q.type : 'chips',
                    options: Array.isArray(q.options) ? q.options.map(o => String(o).trim()).filter(Boolean) : [],
                    required: Boolean(q.required),
                    placeholder: String(q.placeholder || '')
                }));
        }
        if (autoPublishWebsiteReviews !== undefined) form.autoPublishWebsiteReviews = Boolean(autoPublishWebsiteReviews);
        if (allowPhotoUpload !== undefined) form.allowPhotoUpload = Boolean(allowPhotoUpload);
        if (askWebsitePermission !== undefined) form.askWebsitePermission = Boolean(askWebsitePermission);

        await form.save();
        res.json({ success: true, data: form });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Create shareable customer feedback link
// @route  POST /api/feedback/admin/links
const createFeedbackLink = async (req, res) => {
    try {
        const { label, prefillName, prefillService, customQuestions } = req.body;
        if (!label || !String(label).trim()) {
            return res.status(400).json({ success: false, message: 'Link label is required.' });
        }
        const shortSlug = crypto.randomBytes(3).toString('hex');
        const token = `dcc-${shortSlug}`;

        const link = await FeedbackLink.create({
            token,
            label: String(label).trim(),
            prefillName: String(prefillName || '').trim(),
            prefillService: String(prefillService || '').trim(),
            customQuestions: Array.isArray(customQuestions) ? customQuestions : [],
            active: true,
            createdBy: req.admin?._id || null
        });

        res.status(201).json({ success: true, data: link });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Toggle link active status
// @route  PATCH /api/feedback/admin/links/:id/toggle
const toggleFeedbackLink = async (req, res) => {
    try {
        const link = await FeedbackLink.findById(req.params.id);
        if (!link) return res.status(404).json({ success: false, message: 'Link not found' });
        link.active = !link.active;
        await link.save();
        res.json({ success: true, data: link });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Delete feedback link
// @route  DELETE /api/feedback/admin/links/:id
const deleteFeedbackLink = async (req, res) => {
    try {
        await FeedbackLink.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Link deleted' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Publish or unpublish a feedback submission to website Testimonials
// @route  PATCH /api/feedback/admin/submissions/:id/publish
const toggleSubmissionPublish = async (req, res) => {
    try {
        const submission = await FeedbackSubmission.findById(req.params.id);
        if (!submission) return res.status(404).json({ success: false, message: 'Submission not found' });

        if (submission.status === 'published' && submission.publishedTestimonialId) {
            await Testimonial.findByIdAndUpdate(submission.publishedTestimonialId, { active: false });
            submission.status = 'pending';
        } else {
            if (submission.publishedTestimonialId) {
                const updated = await Testimonial.findByIdAndUpdate(
                    submission.publishedTestimonialId,
                    { active: true },
                    { new: true }
                );
                if (!updated) {
                    const newT = await Testimonial.create({
                        name: submission.customerName || 'Verified Customer',
                        role: submission.customerRole || 'Customer',
                        message: submission.remark || submission.answers?.map(a => a.answer).filter(Boolean).join(' • ') || 'Great service experience!',
                        rating: submission.rating || 5,
                        image: submission.photo || '',
                        active: true,
                        order: 0
                    });
                    submission.publishedTestimonialId = newT._id;
                }
            } else {
                const newT = await Testimonial.create({
                    name: submission.customerName || 'Verified Customer',
                    role: submission.customerRole || 'Customer',
                    message: submission.remark || submission.answers?.map(a => a.answer).filter(Boolean).join(' • ') || 'Great service experience!',
                    rating: submission.rating || 5,
                    image: submission.photo || '',
                    active: true,
                    order: 0
                });
                submission.publishedTestimonialId = newT._id;
            }
            submission.showOnWebsite = true;
            submission.status = 'published';
        }

        await submission.save();
        res.json({ success: true, data: submission });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Delete feedback submission
// @route  DELETE /api/feedback/admin/submissions/:id
const deleteFeedbackSubmission = async (req, res) => {
    try {
        await FeedbackSubmission.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Feedback deleted' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = {
    upload,
    getPublicFeedbackForm,
    submitFeedback,
    getAdminFeedbackOverview,
    updateAdminFeedbackForm,
    createFeedbackLink,
    toggleFeedbackLink,
    deleteFeedbackLink,
    toggleSubmissionPublish,
    deleteFeedbackSubmission
};
