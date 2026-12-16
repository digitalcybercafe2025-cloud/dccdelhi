const Service = require('../models/Service');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { sendTelegramAlert, escapeHtml, getAdminBaseUrl } = require('../utils/telegramService');

// Multer storage for service images
const serviceStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/services');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `service-${Date.now()}${ext}`);
    }
});

const serviceUpload = multer({
    storage: serviceStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp|gif/;
        const ext = allowed.test(path.extname(file.originalname).toLowerCase());
        const mime = allowed.test(file.mimetype);
        if (ext && mime) cb(null, true);
        else cb(new Error('Only image files allowed'));
    }
});

const sortServicesAsc = (list) => {
    return list.sort((a, b) => {
        const pa = a.priority > 0 ? a.priority : Number.MAX_SAFE_INTEGER;
        const pb = b.priority > 0 ? b.priority : Number.MAX_SAFE_INTEGER;
        if (pa !== pb) return pa - pb;
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    });
};

// @desc    Get all services
// @route   GET /api/services
// @access  Public
const getServices = async (req, res) => {
    try {
        const raw = await Service.find({ active: true, isDraft: { $ne: true } });
        const services = sortServicesAsc(raw);
        res.status(200).json({ success: true, count: services.length, data: services });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// @desc    Get ALL services including inactive (admin)
// @route   GET /api/services/all
// @access  Private
const getAllServices = async (req, res) => {
    try {
        const raw = await Service.find({});
        const services = sortServicesAsc(raw);
        res.status(200).json({ success: true, count: services.length, data: services });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// @desc    Get single service
// @route   GET /api/services/:id
// @access  Public
const getServiceById = async (req, res) => {
    try {
        let service = null;
        if (mongoose.Types.ObjectId.isValid(req.params.id)) {
            service = await Service.findById(req.params.id);
        }
        if (!service) {
            // Try title or normalized slug match
            const cleaned = req.params.id.replace(/[-_]/g, ' ');
            service = await Service.findOne({
                title: { $regex: new RegExp(`^${cleaned}$`, 'i') }
            });
        }
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service not found' });
        }
        res.status(200).json({ success: true, data: service });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

const normalizeServicePayload = (rawBody, file) => {
    const data = { ...rawBody };
    if (file) {
        data.image = `/uploads/services/${file.filename}`;
    }

    // Parse legacy categorized string arrays
    ['mandatoryDocs', 'idProofs', 'addressProofs', 'otherDocs', 'requiredDocs'].forEach(field => {
        if (data[field] !== undefined && typeof data[field] === 'string') {
            const trimmed = data[field].trim();
            if (!trimmed) {
                data[field] = [];
            } else {
                try {
                    const parsed = JSON.parse(trimmed);
                    data[field] = Array.isArray(parsed) ? parsed : [String(parsed)];
                } catch {
                    data[field] = trimmed.split(',').map(d => d.trim()).filter(Boolean);
                }
            }
        }
    });

    // Parse flexible dynamic documentConfigs (Service & Sub-Type configs)
    if (data.documentConfigs !== undefined) {
        let parsedConfigs = data.documentConfigs;
        if (typeof parsedConfigs === 'string') {
            try {
                parsedConfigs = JSON.parse(parsedConfigs);
            } catch {
                parsedConfigs = [];
            }
        }
        if (Array.isArray(parsedConfigs)) {
            data.documentConfigs = parsedConfigs
                .filter(cfg => cfg && cfg.subTypeKey && cfg.subTypeLabel)
                .map(cfg => ({
                    subTypeKey: String(cfg.subTypeKey).trim(),
                    subTypeLabel: String(cfg.subTypeLabel).trim(),
                    documents: Array.isArray(cfg.documents)
                        ? cfg.documents
                            .filter(d => d && String(d.name || '').trim())
                            .map(d => ({
                                name: String(d.name).trim(),
                                required: d.required !== false,
                            }))
                        : [],
                }));
        } else {
            delete data.documentConfigs;
        }
    }

    // Sync requiredDocs cleanly if omitted
    if (!data.requiredDocs || data.requiredDocs.length === 0) {
        const configDocNames = Array.isArray(data.documentConfigs)
            ? Array.from(new Set(data.documentConfigs.flatMap(c => (c.documents || []).map(d => d.name))))
            : [];
        const combined = [
            ...(data.mandatoryDocs || []),
            ...(data.idProofs || []),
            ...(data.addressProofs || []),
            ...(data.otherDocs || []),
            ...configDocNames,
        ];
        if (combined.length > 0) data.requiredDocs = Array.from(new Set(combined));
    }

    // Physical visit classification (Module 4)
    if (data.visitType && ['online', 'physical_visit', 'conditional_visit', 'official_appointment'].includes(data.visitType)) {
        data.visitType = data.visitType;
    } else if (data.visitType) {
        data.visitType = 'online';
    }
    if (data.visitNote !== undefined) {
        data.visitNote = String(data.visitNote || '').trim();
    }

    // Dynamic service-specific fields (Module 6)
    if (data.serviceSpecificFields !== undefined) {
        let fields = data.serviceSpecificFields;
        if (typeof fields === 'string') {
            try { fields = JSON.parse(fields); } catch { fields = []; }
        }
        if (Array.isArray(fields)) {
            data.serviceSpecificFields = fields
                .filter(f => f && f.name && f.label)
                .map(f => ({
                    name: String(f.name).trim(),
                    label: String(f.label).trim(),
                    type: ['text', 'date', 'select', 'number', 'tel'].includes(f.type) ? f.type : 'text',
                    required: Boolean(f.required),
                    options: Array.isArray(f.options) ? f.options.map(o => String(o).trim()).filter(Boolean) : [],
                    placeholder: String(f.placeholder || '').trim(),
                    helpText: String(f.helpText || '').trim()
                }));
        }
    }

    // Draft status flag (Module 7)
    if (data.isDraft !== undefined) {
        data.isDraft = data.isDraft === true || data.isDraft === 'true';
    }

    return data;
};

// @desc    Create new service
// @route   POST /api/services
// @access  Private (Admin)
const createService = async (req, res) => {
    try {
        const serviceData = normalizeServicePayload(req.body, req.file);
        const service = await Service.create(serviceData);

        const adminUrl = `${getAdminBaseUrl()}/admin/services`;
        const alertText =
            `🆕 <b>नई Service जोड़ी गई!</b>\n\n` +
            `📌 <b>Service:</b> ${escapeHtml(service.title)}\n` +
            `💰 <b>Fee:</b> ₹${escapeHtml(service.fee ?? 0)}\n` +
            `📂 <b>Category:</b> ${escapeHtml(service.category || 'General')}\n` +
            `⏱️ <b>Estimated Time:</b> ${escapeHtml(service.estimatedDays || '3-5 working days')}\n\n` +
            `🔗 <a href="${adminUrl}">Admin Services देखें</a>`;
        await sendTelegramAlert(alertText);

        res.status(201).json({ success: true, data: service });
    } catch (error) {
        res.status(400).json({ success: false, message: 'Invalid data', error: error.message });
    }
};

// @desc    Update service
// @route   PUT /api/services/:id
// @access  Private (Admin)
const updateService = async (req, res) => {
    try {
        const updateData = normalizeServicePayload(req.body, req.file);
        const service = await Service.findByIdAndUpdate(req.params.id, updateData, {
            new: true,
            runValidators: true
        });
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service not found' });
        }
        res.status(200).json({ success: true, data: service });
    } catch (error) {
        res.status(400).json({ success: false, message: 'Invalid data', error: error.message });
    }
};

// @desc    Toggle service active status
// @route   PATCH /api/services/:id/toggle
// @access  Private (Admin)
const toggleService = async (req, res) => {
    try {
        const service = await Service.findById(req.params.id);
        if (!service) return res.status(404).json({ success: false, message: 'Service not found' });
        service.active = !service.active;
        await service.save();
        res.status(200).json({ success: true, data: service });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// @desc    Delete service
// @route   DELETE /api/services/:id
// @access  Private (Admin)
const deleteService = async (req, res) => {
    try {
        const service = await Service.findByIdAndDelete(req.params.id);
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service not found' });
        }
        res.status(200).json({ success: true, message: 'Service deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

module.exports = {
    getServices,
    getAllServices,
    getServiceById,
    createService,
    updateService,
    toggleService,
    deleteService,
    serviceUpload
};
