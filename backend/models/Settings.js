const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
    siteName: { type: String, default: 'Digital Cyber Cafe' },
    contactNumber: { type: String, default: '8445221632' },
    whatsapp: { type: String, default: '8445221632' },
    email: { type: String, default: 'digitalcybercafe@gmail.com' },
    address: { type: String, default: 'Mangolpuri, Delhi' },
    slogan: { type: String, default: 'Bridging the digital divide with security and speed.' },
    footerText: { type: String, default: '© 2026 Digital Cyber Cafe Mangolpuri • Powered by Digital Cyber Zone' },
    instagramUrl: { type: String, default: '' },
    facebookUrl: { type: String, default: '' },
    threadsUrl: { type: String, default: '' },
    twitterUrl: { type: String, default: '' },
    youtubeUrl: { type: String, default: '' },
    googleMapsUrl: { type: String, default: 'https://maps.google.com/?q=Digital+Cyber+Cafe+Mangolpuri+Delhi' },
    upiId: { type: String, default: '8445221632@upi' },
    upiPayeeName: { type: String, default: 'Digital Cyber Cafe' },
    // Digital Solutions & Service Costs
    appStartingFee: { type: String, default: '₹4,999/- onwards' },
    webStartingFee: { type: String, default: '₹2,999/- onwards' },
    designStartingFee: { type: String, default: '₹499/- onwards' },
    techStartingFee: { type: String, default: '₹150/- onwards' },
    // Legal & Policy Content
    privacyPolicy: { type: String, default: '' },
    termsAndConditions: { type: String, default: '' },
    disclaimer: { type: String, default: '' },
    // Hero Carousel Settings
    heroAutoplay: { type: Boolean, default: true },
    heroInterval: { type: Number, default: 5 },
    heroShowIndicators: { type: Boolean, default: true },
    heroShowArrows: { type: Boolean, default: true },
    heroTransition: { type: String, default: 'fade' },
    // Testimonials Settings
    testimonialAutoplay: { type: Boolean, default: true },
    testimonialInterval: { type: Number, default: 5 },
    testimonialMinRating: { type: Number, default: 4 },
    testimonialShowAvatar: { type: Boolean, default: true },
    testimonialCardsDesktop: { type: Number, default: 8 },
    testimonialAnimation: {
        type: String,
        enum: ['slide', 'fade-pop', 'zoom', 'flip', 'cascade', 'mixed'],
        default: 'fade-pop'
    },
    testimonialAnimationSpeed: {
        type: String,
        enum: ['slow', 'normal', 'fast'],
        default: 'normal'
    },
    testimonialStagger: { type: Boolean, default: true },
    // Service Card Hover Animation Setting
    serviceCardHoverEffect: {
        type: String,
        enum: ['lift-glow', 'rainbow-border', 'glass-shine', 'tilt-3d', 'border-pulse'],
        default: 'lift-glow'
    },
    // Footer Live Trust Stats Settings
    footerStatsEnabled: { type: Boolean, default: true },
    footerStatsMode: { type: String, enum: ['live', 'hybrid', 'custom'], default: 'live' },
    happyCustomersBase: { type: Number, default: 0 },
    happyCustomersCustom: { type: Number, default: 0 },
    happyCustomersVisible: { type: Boolean, default: true },
    avgRatingCustom: { type: Number, default: 0 },
    avgRatingVisible: { type: Boolean, default: true },
    liveCountSource: { type: String, enum: ['visitors', 'reviews'], default: 'visitors' },
    liveCountBase: { type: Number, default: 0 },
    liveCountCustom: { type: Number, default: 0 },
    liveCountVisible: { type: Boolean, default: true },
    otherServiceCategories: {
        type: [
            {
                key: { type: String, required: true, trim: true },
                name: { type: String, required: true, trim: true },
                subtitle: { type: String, default: '', trim: true },
                icon: { type: String, default: 'layers', trim: true },
                color: { type: String, default: 'blue', trim: true },
                badge: { type: String, default: '', trim: true }
            }
        ],
        default: [
            { key: 'basic', name: 'Basic', subtitle: 'Simple & Essential', icon: 'layers', color: 'blue', badge: '' },
            { key: 'professional', name: 'Professional', subtitle: 'Most Popular Choice', icon: 'crown', color: 'orange', badge: 'Popular' },
            { key: 'premium', name: 'Premium', subtitle: 'Advanced & Custom', icon: 'star', color: 'amber', badge: '' }
        ]
    },
    adminInviteCodeHash: { type: String, select: false },
    telegramBotToken: { type: String, default: '', select: false },
    telegramAdminChatId: { type: String, default: '', select: false }
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
