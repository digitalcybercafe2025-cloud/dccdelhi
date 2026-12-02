const mongoose = require('mongoose');

const uploadedFileSchema = new mongoose.Schema({
    name: { type: String, required: true },
    url: { type: String, required: true },
    mimetype: { type: String, default: '' },
    size: { type: Number, default: 0 }
}, { _id: false });

const otherServiceOrderSchema = new mongoose.Schema({
    trackingId: { type: String, required: true, unique: true, index: true },
    otherServiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'OtherService', required: true },
    serviceTitle: { type: String, required: true },
    categoryTag: { type: String, default: 'Design' },
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true },
    deliveryType: { type: String, enum: ['pickup', 'home_delivery'], default: 'pickup' },
    address: { type: String, default: '', trim: true },
    quantity: { type: Number, default: 1, min: 1 },
    printTitle: { type: String, default: '', trim: true },
    selectedOptions: { type: Map, of: String, default: {} },
    instructions: { type: String, default: '', trim: true },
    uploadedFiles: { type: [uploadedFileSchema], default: [] },
    amount: { type: Number, required: true, default: 0 },
    paymentDetails: {
        amount: { type: Number, default: 0 },
        method: { type: String, enum: ['upi', 'cash'], default: 'upi' },
        utrNumber: { type: String, default: '' },
        paymentStatus: {
            type: String,
            enum: ['PENDING_VERIFICATION', 'PAYMENT_PENDING', 'PAID', 'REJECTED'],
            default: 'PENDING_VERIFICATION'
        },
        rejectionReason: { type: String, default: '' }
    },
    status: {
        type: String,
        enum: ['received', 'designing', 'printing', 'ready', 'completed', 'rejected'],
        default: 'received'
    },
    adminNote: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
    finalProofUrl: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('OtherServiceOrder', otherServiceOrderSchema);
