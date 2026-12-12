const axios = require('axios');

/**
 * Escapes HTML special characters for Telegram HTML parse_mode.
 */
const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

/**
 * Returns the configured frontend base URL for admin deep-links.
 */
const getAdminBaseUrl = () => {
    const raw = process.env.FRONTEND_URL || 'http://localhost:3000';
    return raw.replace(/\/+$/, '');
};

/**
 * Sends an HTML-formatted message to the configured Telegram admin chat.
 * Fails gracefully if credentials are not configured or network errors occur.
 */
const sendTelegramAlert = async (message) => {
    try {
        const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
        const chatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();

        if (
            !token ||
            !chatId ||
            token.includes('यहाँ_अपना') ||
            chatId.includes('यहाँ_अपनी')
        ) {
            return { sent: false, reason: 'Telegram credentials not configured' };
        }

        const url = `https://api.telegram.org/bot${token}/sendMessage`;
        await axios.post(
            url,
            {
                chat_id: chatId,
                text: message,
                parse_mode: 'HTML',
                disable_web_page_preview: true
            },
            { timeout: 10000 }
        );

        console.log('📲 Telegram alert sent successfully');
        return { sent: true };
    } catch (error) {
        console.warn('⚠️ Telegram alert failed:', error?.response?.data?.description || error.message);
        return { sent: false, reason: error.message };
    }
};

module.exports = {
    sendTelegramAlert,
    escapeHtml,
    getAdminBaseUrl
};
