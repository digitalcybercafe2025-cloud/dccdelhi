const mongoose = require('mongoose');

const feedbackLinkSchema = new mongoose.Schema({
    token: { type: String, required: true, unique: true, index: true, trim: true },
    label: { type: String, required: true, trim: true },
    prefillName: { type: String, default: '', trim: true },
    prefillService: { type: String, default: '', trim: true },
    customQuestions: {
        type: [{
            id: { type: String, required: true },
            label: { type: String, required: true },
            type: { type: String, enum: ['chips', 'text', 'rating'], default: 'chips' },
            options: [{ type: String }],
            required: { type: Boolean, default: false },
            placeholder: { type: String, default: '' }
        }],
        default: []
    },
    active: { type: Boolean, default: true },
    submissionsCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' }
}, { timestamps: true });

module.exports = mongoose.model('FeedbackLink', feedbackLinkSchema);
