const https = require('https');
const axios = require('axios');
const Settings = require('../models/Settings');

// Force IPv4 on cloud hosts like Render where IPv6 routing is unavailable (prevents ENETUNREACH)
const ipv4Agent = new https.Agent({ family: 4, keepAlive: true });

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
    const raw =
        process.env.FRONTEND_URL ||
        (process.env.NODE_ENV === 'production' ? 'https://dccdelhi-two.vercel.app' : 'http://localhost:3000');
    return raw.replace(/\/+$/, '');
};

/**
 * Sends an HTML-formatted message to the configured Telegram admin chat.
 * Checks environment variables first, then falls back to Settings in MongoDB.
 */
const sendTelegramAlert = async (message) => {
    try {
        let token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
        let chatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();

        if (!token || !chatId || token.includes('यहाँ_अपना') || chatId.includes('यहाँ_अपनी')) {
            const settings = await Settings.findOne().select('+telegramBotToken +telegramAdminChatId').lean();
            if (settings) {
                token = (settings.telegramBotToken || '').trim();
                chatId = (settings.telegramAdminChatId || '').trim();
            }
        }

        if (
            !token ||
            !chatId ||
            token.includes('यहाँ_अपना') ||
            chatId.includes('यहाँ_अपनी')
        ) {
            console.warn('⚠️ Telegram skipped: TELEGRAM_BOT_TOKEN / TELEGRAM_ADMIN_CHAT_ID not set');
            return { sent: false, reason: 'Telegram credentials not configured' };
        }

        const url = `https://api.telegram.org/bot${token}/sendMessage`;
        const payload = {
            chat_id: chatId,
            text: message,
            parse_mode: 'HTML',
            disable_web_page_preview: true
        };

        const maxAttempts = 3;
        let lastError = null;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                await axios.post(url, payload, {
                    timeout: 15000,
                    httpsAgent: ipv4Agent
                });
                console.log('📲 Telegram alert sent successfully');
                return { sent: true };
            } catch (err) {
                lastError = err;
                const status = err?.response?.status;
                const isClientError = status && status >= 400 && status < 500;
                if (isClientError || attempt === maxAttempts) {
                    throw err;
                }
                await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
            }
        }
        throw lastError;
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
