const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
    questionId: { type: String, required: true },
    label: { type: String, required: true },
    answer: { type: String, default: '' }
}, { _id: false });

const feedbackSubmissionSchema = new mongoose.Schema({
    linkId: { type: mongoose.Schema.Types.ObjectId, ref: 'FeedbackLink', default: null },
    linkToken: { type: String, default: 'direct', index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    answers: { type: [answerSchema], default: [] },
    showOnWebsite: { type: Boolean, default: false },
    customerName: { type: String, default: 'Verified Customer', trim: true },
    customerRole: { type: String, default: 'Customer', trim: true },
    remark: { type: String, default: '', trim: true },
    photo: { type: String, default: '' },
    publishedTestimonialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Testimonial', default: null },
    status: { type: String, enum: ['published', 'pending', 'private'], default: 'private' }
}, { timestamps: true });

module.exports = mongoose.model('FeedbackSubmission', feedbackSubmissionSchema);
