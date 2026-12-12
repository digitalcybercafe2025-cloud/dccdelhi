const mongoose = require('mongoose');

const visitorLogSchema = new mongoose.Schema(
    {
        visitorId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        isRepeat: {
            type: Boolean,
            default: false
        },
        visitCount: {
            type: Number,
            default: 1
        },
        lastPage: {
            type: String,
            default: '/'
        },
        firstVisitedAt: {
            type: Date,
            default: Date.now
        },
        lastSeenAt: {
            type: Date,
            default: Date.now,
            index: true
        },
        lastNotifiedAt: {
            type: Date,
            default: null
        },
        userAgent: {
            type: String,
            default: ''
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('VisitorLog', visitorLogSchema);
