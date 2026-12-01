const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    id: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: ['chips', 'text', 'rating'], default: 'chips' },
    options: [{ type: String, trim: true }],
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: '' }
}, { _id: false });

const feedbackFormSchema = new mongoose.Schema({
    title: { type: String, default: 'Share Your Experience' },
    subtitle: { type: String, default: 'Digital Cyber Cafe • Quick Customer Feedback' },
    questions: {
        type: [questionSchema],
        default: [
            {
                id: 'service_used',
                label: 'Aapne kaun sa kaam / service karwaya?',
                type: 'chips',
                options: ['PAN Card', 'Aadhaar Update', 'Income / Caste / Domicile', 'Passport / Voter ID', 'Form Filling / Print', 'Other'],
                required: true,
                placeholder: 'Ya apni service likhein...'
            },
            {
                id: 'satisfaction',
                label: 'Kaam ki speed aur quality se aap kitne satisfied hain?',
                type: 'chips',
                options: ['Bahut Badhiya (Excellent)', 'Accha (Good)', 'Theek-Thaak (Average)', 'Sudhar ki zarurat hai'],
                required: true,
                placeholder: ''
            },
            {
                id: 'staff_support',
                label: 'Staff ka behaviour aur guidance kaisa laga?',
                type: 'chips',
                options: ['Very Supportive', 'Helpful & Polite', 'Normal', 'Needs Improvement'],
                required: false,
                placeholder: ''
            }
        ]
    },
    autoPublishWebsiteReviews: { type: Boolean, default: true },
    allowPhotoUpload: { type: Boolean, default: true },
    askWebsitePermission: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('FeedbackForm', feedbackFormSchema);
