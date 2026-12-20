const mongoose = require('mongoose');

const liveNoticeSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    shortDescription: { type: String },
    type: { type: String, default: 'Important' }, // Important, Special, Alert, Festival, Scheme, Offer
    noticeCategory: { type: String, default: 'Job Vacancy' },
    badge: { type: String, default: 'LIVE' },
    badges: { type: [String], default: ['LIVE'] },
    icon: { type: String, default: '⚡' }, // Lucide icon or emoji
    iconType: { type: String, enum: ['emoji', 'lucide', 'image'], default: 'emoji' },
    iconImage: { type: String }, // uploaded image URL
    status: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    priority: { type: String, enum: ['High', 'Normal', 'Low'], default: 'Normal' },
    startDate: { type: Date },
    expiryDate: { type: Date },
    isLifetime: { type: Boolean, default: false },
    actionText: { type: String }, // e.g. "Apply Now"
    actionUrl: { type: String }, // e.g. "/apply/..."
    titleColor: { type: String, default: '' }, // custom font color for Title
    descriptionColor: { type: String, default: '' }, // custom font color for Description
    actionButtonStyle: { type: String, default: 'blue' }, // 'blue' or 'gradient'
    postName: { type: String, default: '' },
    totalPosts: { type: String, default: '' },
    qualification: { type: String, default: '' },
    highestQualification: { type: String, default: '' },
    metaKeywords: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('LiveNotice', liveNoticeSchema);
