const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/feedbackController');

// Public customer review endpoints
router.get('/form', getPublicFeedbackForm);
router.get('/form/:token', getPublicFeedbackForm);
router.post('/submit', upload.single('photo'), submitFeedback);

// Protected admin management endpoints
router.get('/admin/overview', protect, getAdminFeedbackOverview);
router.put('/admin/form', protect, updateAdminFeedbackForm);
router.post('/admin/links', protect, createFeedbackLink);
router.patch('/admin/links/:id/toggle', protect, toggleFeedbackLink);
router.delete('/admin/links/:id', protect, deleteFeedbackLink);
router.patch('/admin/submissions/:id/publish', protect, toggleSubmissionPublish);
router.delete('/admin/submissions/:id', protect, deleteFeedbackSubmission);

module.exports = router;
