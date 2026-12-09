import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/+$/, '')
    : (import.meta.env.DEV
        ? `${window.location.protocol}//${window.location.hostname}:5000`
        : 'https://dccdelhi.onrender.com');

export const normalizeExternalMediaUrl = (url: string): string => {
    const trimmed = url.trim();
    if (!trimmed) return '';

    // Convert Google Drive sharing / viewer / uc links to direct thumbnail stream
    const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveFileMatch?.[1]) {
        return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w1000`;
    }
    const driveIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/);
    if (driveIdMatch?.[1]) {
        return `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w1000`;
    }

    return trimmed;
};

export const getMediaUrl = (url?: string): string => {
    if (!url) return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
        return trimmed;
    }
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return normalizeExternalMediaUrl(trimmed);
    }
    const cleanUrl = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${API_BASE}${cleanUrl}`;
};

const API_URL = `${API_BASE}/api`;

const api = axios.create({
    baseURL: API_URL, // Backend URL
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add a request interceptor to add the auth token and ensure proper multipart headers
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('mangolpuri_admin_token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        // When sending FormData, delete explicit Content-Type so Axios & browser can set multipart boundary
        if (config.data instanceof FormData && config.headers) {
            if (typeof (config.headers as any).delete === 'function') {
                (config.headers as any).delete('Content-Type');
                (config.headers as any).delete('content-type');
            } else {
                delete (config.headers as any)['Content-Type'];
                delete (config.headers as any)['content-type'];
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;
