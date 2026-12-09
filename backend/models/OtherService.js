const mongoose = require('mongoose');

const customOptionGroupSchema = new mongoose.Schema({
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    choices: [{ type: String, trim: true }],
    required: { type: Boolean, default: false }
}, { _id: false });

const otherServiceSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    serviceCategory: { type: String, default: 'professional', trim: true },
    categoryTag: { type: String, default: 'Design', trim: true },
    color: {
        type: String,
        enum: ['blue', 'pink', 'green', 'orange', 'purple', 'amber', 'rose', 'sky'],
        default: 'blue'
    },
    startingPrice: { type: Number, required: true, default: 99, min: 0 },
    image: { type: String, default: '' },
    priority: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    estimatedDays: { type: String, default: '1-3 working days' },
    orderFormConfig: {
        allowQuantity: { type: Boolean, default: true },
        quantityOptions: { type: [Number], default: [1, 5, 10, 25, 50] },
        allowHomeDelivery: { type: Boolean, default: true },
        requireFileUpload: { type: Boolean, default: false },
        allowFileUpload: { type: Boolean, default: true },
        enableCustomFields: { type: Boolean, default: false },
        uploadLabel: { type: String, default: 'Upload Photo / Logo / Reference Sample (Optional)' },
        customHeadingPlaceholder: { type: String, default: 'Business / Event / Person Name to Print' },
        optionGroups: { type: [customOptionGroupSchema], default: [] }
    }
}, { timestamps: true });

module.exports = mongoose.model('OtherService', otherServiceSchema);
