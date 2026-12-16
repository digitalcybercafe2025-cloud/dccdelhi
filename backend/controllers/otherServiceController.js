const OtherService = require('../models/OtherService');
const OtherServiceOrder = require('../models/OtherServiceOrder');
const { sendTelegramAlert, escapeHtml, getAdminBaseUrl } = require('../utils/telegramService');
const Settings = require('../models/Settings');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DEFAULT_OTHER_SERVICE_CATEGORIES = [
    { key: 'basic', name: 'Basic', subtitle: 'Simple & Essential', icon: 'layers', color: 'blue', badge: '' },
    { key: 'professional', name: 'Professional', subtitle: 'Most Popular Choice', icon: 'crown', color: 'orange', badge: 'Popular' },
    { key: 'premium', name: 'Premium', subtitle: 'Advanced & Custom', icon: 'star', color: 'amber', badge: '' }
];

const DEFAULT_OTHER_SERVICES = [
    {
        title: 'Poster & Banner Design',
        description: 'Event, Business, Social Media Posters, Banners & More',
        categoryTag: 'Design',
        color: 'blue',
        startingPrice: 99,
        priority: 8,
        estimatedDays: '24-48 hours',
        image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: true,
            quantityOptions: [1, 5, 10, 25, 50],
            allowHomeDelivery: true,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Logo / Photo / Reference Sketch (Optional)',
            customHeadingPlaceholder: 'Event or Business Name for Poster',
            optionGroups: [
                { key: 'size', label: 'Size / Format', choices: ['Social Media Post (1:1)', 'A4 Print', 'A3 Print', 'Flex Banner (3x2 ft)', 'Flex Banner (6x3 ft)'], required: true },
                { key: 'finish', label: 'Output / Finish', choices: ['Digital HD (PNG/PDF)', 'Glossy Print', 'Matte Print', 'Star Flex Banner'], required: true }
            ]
        }
    },
    {
        title: 'Visiting Card Design',
        description: 'Professional & Customized Business Visiting Cards',
        categoryTag: 'Print',
        color: 'pink',
        startingPrice: 149,
        priority: 7,
        estimatedDays: '2-3 working days',
        image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: true,
            quantityOptions: [100, 250, 500, 1000],
            allowHomeDelivery: true,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Brand Logo / Old Card Photo (Optional)',
            customHeadingPlaceholder: 'Business Name & Tagline for Card',
            optionGroups: [
                { key: 'sides', label: 'Printing Side', choices: ['Single Side', 'Both Sides (Front & Back)'], required: true },
                { key: 'finish', label: 'Card Paper & Finish', choices: ['350 GSM Matte', '350 GSM Glossy', 'Velvet Touch', 'PVC Plastic Card'], required: true }
            ]
        }
    },
    {
        title: 'ID Card Printing',
        description: 'School, College, Employee & PVC Smart Cards',
        categoryTag: 'ID Card',
        color: 'green',
        startingPrice: 99,
        priority: 6,
        estimatedDays: '1-2 working days',
        image: 'https://images.unsplash.com/photo-1633409361618-c73427e4e206?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: true,
            quantityOptions: [1, 10, 25, 50, 100],
            allowHomeDelivery: true,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Passport Photo / School Logo / Excel List',
            customHeadingPlaceholder: 'School / Office / Organization Name',
            optionGroups: [
                { key: 'cardType', label: 'Card Type', choices: ['PVC Card Only', 'PVC Card + Holder', 'PVC Card + Printed Lanyard (Ribbon)'], required: true },
                { key: 'orientation', label: 'Orientation', choices: ['Vertical (Portrait)', 'Horizontal (Landscape)'], required: false }
            ]
        }
    },
    {
        title: 'Calendar Printing',
        description: 'Custom Wall & Desk Calendars (Personal & Business)',
        categoryTag: 'Calendar',
        color: 'orange',
        startingPrice: 149,
        priority: 5,
        estimatedDays: '2-4 working days',
        image: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: true,
            quantityOptions: [1, 5, 10, 25, 50],
            allowHomeDelivery: true,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Photos / Shop Branding for Calendar',
            customHeadingPlaceholder: 'Shop / Family Name for Calendar Header',
            optionGroups: [
                { key: 'calendarType', label: 'Calendar Style', choices: ['Table / Desk Calendar (Spiral)', 'Wall Calendar (Single Poster)', 'Wall Calendar (6-Sheet)', 'Wall Calendar (12-Sheet)'], required: true }
            ]
        }
    },
    {
        title: 'Photo Framing',
        description: 'Simple & Premium Photo Framing Options',
        categoryTag: 'Framing',
        color: 'purple',
        startingPrice: 199,
        priority: 4,
        estimatedDays: '1-2 working days',
        image: 'https://images.unsplash.com/photo-1513519245088-0292954e93c6?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: true,
            quantityOptions: [1, 2, 3, 5, 10],
            allowHomeDelivery: true,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload High-Quality Photo for Framing',
            customHeadingPlaceholder: 'Caption / Gift Message (Optional)',
            optionGroups: [
                { key: 'frameSize', label: 'Frame Size', choices: ['5×7 inch (Desk)', '8×12 inch (A4 Wall)', '12×18 inch (Large Wall)', 'Collage Frame'], required: true },
                { key: 'frameStyle', label: 'Frame Border Style', choices: ['Matte Black', 'Classic Wooden', 'Royal Gold', 'Acrylic Glassless'], required: true }
            ]
        }
    },
    {
        title: 'Badges & Tags',
        description: 'School, Event, Staff & Custom Pin Badges',
        categoryTag: 'Badge',
        color: 'amber',
        startingPrice: 49,
        priority: 3,
        estimatedDays: '1-3 working days',
        image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: true,
            quantityOptions: [1, 10, 25, 50, 100],
            allowHomeDelivery: true,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Logo / Badge Text / Emblem',
            customHeadingPlaceholder: 'Text to Print on Badge (e.g. School Prefect)',
            optionGroups: [
                { key: 'badgeType', label: 'Badge Style', choices: ['Round Pin Badge (58mm)', 'Ribbon Rosette Award Badge', 'Magnetic Name Tag', 'Luggage / Event Tag'], required: true }
            ]
        }
    },
    {
        title: 'Logo Design',
        description: 'Unique & Professional Logo for Your Brand',
        categoryTag: 'Logo',
        color: 'rose',
        startingPrice: 499,
        priority: 2,
        estimatedDays: '2-3 working days',
        image: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: false,
            quantityOptions: [1],
            allowHomeDelivery: false,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Rough Sketch / Inspiration Image (Optional)',
            customHeadingPlaceholder: 'Brand / Shop / Channel Name & Slogan',
            optionGroups: [
                { key: 'package', label: 'Design Package', choices: ['Standard Logo (PNG + JPG)', 'Pro Vector Kit (SVG + Transparent + 3D Mockup)', 'Complete Brand Kit (Logo + Letterhead + Card)'], required: true },
                { key: 'style', label: 'Preferred Color / Style', choices: ['Minimal & Modern', '3D Glossy Royal', 'Traditional / Emblem', 'Designer Choice'], required: false }
            ]
        }
    },
    {
        title: 'Online Apply & More',
        description: 'Form Filling, Registration, Resume & Custom Online Help',
        categoryTag: 'Online',
        color: 'sky',
        startingPrice: 49,
        priority: 1,
        estimatedDays: 'Same Day / 24 hours',
        image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80',
        orderFormConfig: {
            allowQuantity: false,
            quantityOptions: [1],
            allowHomeDelivery: false,
            requireFileUpload: false,
            allowFileUpload: true,
            uploadLabel: 'Upload Related Document / Form PDF / Details (Optional)',
            customHeadingPlaceholder: 'Form / Task Name (e.g. Resume, College Form)',
            optionGroups: [
                { key: 'workType', label: 'Work Category', choices: ['Resume / CV Design', 'Online Exam / College Form', 'Hindi/English Typing & PDF Work', 'Other Custom Online Task'], required: true }
            ]
        }
    }
];

const ensureDefaultOtherServices = async () => {
    const count = await OtherService.countDocuments();
    if (count === 0) {
        await OtherService.insertMany(DEFAULT_OTHER_SERVICES);
    }
};

// @desc   Get active Other Services (public)
// @route  GET /api/other-services
const getOtherServices = async (req, res) => {
    try {
        await ensureDefaultOtherServices();
        const items = await OtherService.find({ active: true }).sort({ priority: -1, createdAt: 1 });
        res.json({ success: true, data: items });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Get single Other Service by ID (public)
// @route  GET /api/other-services/:id
const getOtherServiceById = async (req, res) => {
    try {
        const item = await OtherService.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Service not found' });
        res.json({ success: true, data: item });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Get ALL Other Services (admin)
// @route  GET /api/other-services/admin/all
const getAllOtherServicesAdmin = async (req, res) => {
    try {
        await ensureDefaultOtherServices();
        const items = await OtherService.find({}).sort({ priority: -1, createdAt: 1 });
        res.json({ success: true, data: items });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Seed defaults if missing (admin)
// @route  POST /api/other-services/admin/seed
const seedDefaultOtherServices = async (req, res) => {
    try {
        const existingTitles = new Set((await OtherService.find({}).select('title')).map(s => s.title.toLowerCase()));
        const toInsert = DEFAULT_OTHER_SERVICES.filter(d => !existingTitles.has(d.title.toLowerCase()));
        if (toInsert.length > 0) {
            await OtherService.insertMany(toInsert);
        }
        const all = await OtherService.find({}).sort({ priority: -1, createdAt: 1 });
        res.json({ success: true, added: toInsert.length, data: all });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Create Other Service (admin)
// @route  POST /api/other-services
const createOtherService = async (req, res) => {
    try {
        const body = req.body;
        let imageUrl = body.image || '';
        if (req.file) {
            imageUrl = `/uploads/${req.file.filename}`;
        }

        let orderFormConfig = body.orderFormConfig;
        if (typeof orderFormConfig === 'string') {
            try { orderFormConfig = JSON.parse(orderFormConfig); } catch { orderFormConfig = {}; }
        }

        const created = await OtherService.create({
            title: String(body.title || '').trim(),
            description: String(body.description || '').trim(),
            serviceCategory: String(body.serviceCategory || 'professional').trim(),
            categoryTag: String(body.categoryTag || 'Design').trim(),
            color: body.color || 'blue',
            startingPrice: Number(body.startingPrice) || 0,
            image: imageUrl,
            priority: Number(body.priority) || 0,
            active: body.active !== undefined ? (body.active === true || body.active === 'true') : true,
            estimatedDays: body.estimatedDays || '1-3 working days',
            orderFormConfig: orderFormConfig || {}
        });

        const adminUrl = `${getAdminBaseUrl()}/admin/services`;
        const alertText =
            `✨ <b>नई Other Service जोड़ी गई!</b>\n\n` +
            `📌 <b>Service:</b> ${escapeHtml(created.title)}\n` +
            `🏷️ <b>Tag:</b> ${escapeHtml(created.categoryTag || 'Design')}\n` +
            `💰 <b>Starting Price:</b> ₹${escapeHtml(created.startingPrice ?? 0)}\n` +
            `⏱️ <b>Delivery Time:</b> ${escapeHtml(created.estimatedDays || '1-3 working days')}\n\n` +
            `🔗 <a href="${adminUrl}">Admin Panel देखें</a>`;
        await sendTelegramAlert(alertText);

        res.status(201).json({ success: true, data: created });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Update Other Service (admin)
// @route  PUT /api/other-services/:id
const updateOtherService = async (req, res) => {
    try {
        const item = await OtherService.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Service not found' });

        const body = req.body;
        if (body.title !== undefined) item.title = String(body.title).trim();
        if (body.description !== undefined) item.description = String(body.description).trim();
        if (body.serviceCategory !== undefined) item.serviceCategory = String(body.serviceCategory).trim() || 'professional';
        if (body.categoryTag !== undefined) item.categoryTag = String(body.categoryTag).trim();
        if (body.color !== undefined) item.color = body.color;
        if (body.startingPrice !== undefined) item.startingPrice = Number(body.startingPrice) || 0;
        if (body.priority !== undefined) item.priority = Number(body.priority) || 0;
        if (body.estimatedDays !== undefined) item.estimatedDays = body.estimatedDays;
        if (body.active !== undefined) item.active = (body.active === true || body.active === 'true');

        if (req.file) {
            item.image = `/uploads/${req.file.filename}`;
        } else if (body.image !== undefined) {
            item.image = body.image;
        }

        if (body.orderFormConfig !== undefined) {
            let parsed = body.orderFormConfig;
            if (typeof parsed === 'string') {
                try { parsed = JSON.parse(parsed); } catch { parsed = item.orderFormConfig; }
            }
            item.orderFormConfig = parsed;
        }

        await item.save();
        res.json({ success: true, data: item });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Delete Other Service (admin)
// @route  DELETE /api/other-services/:id
const deleteOtherService = async (req, res) => {
    try {
        await OtherService.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Create customer order for an Other Service (public)
// @route  POST /api/other-services/orders
const createOtherServiceOrder = async (req, res) => {
    try {
        const {
            otherServiceId,
            customerName,
            mobile,
            email,
            deliveryType,
            address,
            quantity,
            printTitle,
            selectedOptions,
            instructions,
            paymentMethod,
            utrNumber
        } = req.body;

        if (!otherServiceId || !customerName || !mobile) {
            return res.status(400).json({ success: false, message: 'Name, Mobile Number, and Service selection are required.' });
        }

        if (!/^[6-9]\d{9}$/.test(String(mobile).trim())) {
            return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
        }

        const svc = await OtherService.findById(otherServiceId);
        if (!svc) {
            return res.status(404).json({ success: false, message: 'Selected service not found.' });
        }

        const method = paymentMethod === 'cash' ? 'cash' : 'upi';
        const cleanUtr = String(utrNumber || '').trim();
        if (method === 'upi' && !cleanUtr) {
            return res.status(400).json({ success: false, message: 'Please enter your 12-digit UPI UTR / Transaction ID.' });
        }

        const qty = Math.max(1, Number(quantity) || 1);
        const estimatedAmount = Number(req.body.amount) > 0
            ? Number(req.body.amount)
            : (svc.startingPrice || 0);

        let parsedOptions = {};
        if (selectedOptions) {
            try {
                parsedOptions = typeof selectedOptions === 'string' ? JSON.parse(selectedOptions) : selectedOptions;
            } catch {
                parsedOptions = {};
            }
        }

        const uploadedFiles = Array.isArray(req.files)
            ? req.files.map(f => ({
                name: f.originalname,
                url: `/uploads/${f.filename}`,
                mimetype: f.mimetype || '',
                size: f.size || 0
            }))
            : [];

        const year = new Date().getFullYear();
        const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
        const trackingId = `ORD-${year}-${randomCode}`;

        const order = await OtherServiceOrder.create({
            trackingId,
            otherServiceId: svc._id,
            serviceTitle: svc.title,
            categoryTag: svc.categoryTag || 'Design',
            customerName: String(customerName).trim().slice(0, 80),
            mobile: String(mobile).trim(),
            email: String(email || '').trim(),
            deliveryType: deliveryType === 'home_delivery' ? 'home_delivery' : 'pickup',
            address: String(address || '').trim().slice(0, 300),
            quantity: qty,
            printTitle: String(printTitle || '').trim().slice(0, 150),
            selectedOptions: parsedOptions,
            instructions: String(instructions || '').trim().slice(0, 800),
            uploadedFiles,
            amount: estimatedAmount,
            paymentDetails: {
                amount: estimatedAmount,
                method,
                utrNumber: cleanUtr,
                paymentStatus: method === 'cash' ? 'PAYMENT_PENDING' : 'PENDING_VERIFICATION'
            },
            status: 'received'
        });

        // Instant Telegram Alert
        const adminUrl = `${getAdminBaseUrl()}/admin/applications`;
        const alertText = [
            `🚨 <b>नया डिज़ाइन / प्रिंट ऑर्डर अलर्ट</b>`,
            `🆔 <b>Order ID:</b> <code>${escapeHtml(trackingId)}</code>`,
            `👤 <b>नाम:</b> ${escapeHtml(customerName)}`,
            `📞 <b>मोबाइल:</b> <code>${escapeHtml(mobile)}</code>`,
            `🎨 <b>सर्विस:</b> ${escapeHtml(svc.title)}`,
            `💰 <b>राशि:</b> ₹${estimatedAmount} (${escapeHtml(method.toUpperCase())})`,
            instructions ? `📝 <b>विवरण:</b> ${escapeHtml(instructions).slice(0, 200)}` : '',
            `🔗 <a href="${adminUrl}">एडमिन पैनल में देखें</a>`
        ].filter(Boolean).join('\n');
        await sendTelegramAlert(alertText);

        res.status(201).json({
            success: true,
            message: 'Order placed successfully!',
            data: order
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Get all Other Service Orders (admin)
// @route  GET /api/other-services/orders/admin
const getOtherServiceOrdersAdmin = async (req, res) => {
    try {
        const orders = await OtherServiceOrder.find({}).sort({ createdAt: -1 });
        res.json({ success: true, data: orders });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Update Other Service Order status / payment / proof (admin)
// @route  PUT /api/other-services/orders/:id
const updateOtherServiceOrder = async (req, res) => {
    try {
        const order = await OtherServiceOrder.findById(req.params.id);
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

        const { status, paymentStatus, adminNote, rejectionReason } = req.body;
        if (status && ['received', 'designing', 'printing', 'ready', 'completed', 'rejected'].includes(status)) {
            order.status = status;
        }
        if (paymentStatus && ['PENDING_VERIFICATION', 'PAYMENT_PENDING', 'PAID', 'REJECTED'].includes(paymentStatus)) {
            order.paymentDetails.paymentStatus = paymentStatus;
        }
        if (adminNote !== undefined) order.adminNote = String(adminNote);
        if (rejectionReason !== undefined) order.rejectionReason = String(rejectionReason);
        if (req.file) {
            order.finalProofUrl = `/uploads/${req.file.filename}`;
        }

        await order.save();
        res.json({ success: true, data: order });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Delete Other Service Order (admin)
// @route  DELETE /api/other-services/orders/:id
const deleteOtherServiceOrder = async (req, res) => {
    try {
        await OtherServiceOrder.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Order deleted' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Download uploaded file or final proof for an order (admin)
// @route  GET /api/other-services/orders/:id/download-proof
const downloadOrderFinalProof = async (req, res) => {
    try {
        const order = await OtherServiceOrder.findOne({ trackingId: req.params.id })
            || await OtherServiceOrder.findById(req.params.id).catch(() => null);
        if (!order || !order.finalProofUrl) {
            return res.status(404).json({ success: false, message: 'Final design/certificate not uploaded yet.' });
        }
        const cleanRel = order.finalProofUrl.replace(/^\/+/, '');
        const absPath = path.join(__dirname, '..', cleanRel);
        if (!fs.existsSync(absPath)) {
            return res.status(404).json({ success: false, message: 'File not found on server.' });
        }
        res.download(absPath);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Get Other Service Categories (public)
// @route  GET /api/other-services/categories
const getOtherServiceCategories = async (req, res) => {
    try {
        const settings = await Settings.findOne({}).select('otherServiceCategories');
        const categories = settings && Array.isArray(settings.otherServiceCategories) && settings.otherServiceCategories.length > 0
            ? settings.otherServiceCategories
            : DEFAULT_OTHER_SERVICE_CATEGORIES;
        res.json({ success: true, data: categories });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc   Update Other Service Categories (admin)
// @route  PUT /api/other-services/admin/categories
const updateOtherServiceCategories = async (req, res) => {
    try {
        const raw = req.body?.categories;
        if (!Array.isArray(raw) || raw.length === 0) {
            return res.status(400).json({ success: false, message: 'At least one category is required.' });
        }
        const cleaned = raw
            .map((cat, idx) => {
                const name = String(cat?.name || '').trim();
                if (!name) return null;
                const rawKey = String(cat?.key || name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
                return {
                    key: rawKey || `cat_${idx + 1}`,
                    name,
                    subtitle: String(cat?.subtitle || '').trim(),
                    icon: String(cat?.icon || 'layers').trim(),
                    color: String(cat?.color || 'blue').trim(),
                    badge: String(cat?.badge || '').trim()
                };
            })
            .filter(Boolean);

        if (cleaned.length === 0) {
            return res.status(400).json({ success: false, message: 'Each category must have a valid name.' });
        }

        let settings = await Settings.findOne({});
        if (!settings) {
            settings = new Settings({});
        }
        settings.otherServiceCategories = cleaned;
        await settings.save();

        res.json({ success: true, data: settings.otherServiceCategories });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = {
    getOtherServices,
    getOtherServiceById,
    getAllOtherServicesAdmin,
    seedDefaultOtherServices,
    getOtherServiceCategories,
    updateOtherServiceCategories,
    createOtherService,
    updateOtherService,
    deleteOtherService,
    createOtherServiceOrder,
    getOtherServiceOrdersAdmin,
    updateOtherServiceOrder,
    deleteOtherServiceOrder,
    downloadOrderFinalProof
};
