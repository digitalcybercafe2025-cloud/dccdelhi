import axios from 'axios';
import type { SyntheticEvent } from 'react';

export const API_BASE = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/+$/, '')
    : (import.meta.env.DEV
        ? `${window.location.protocol}//${window.location.hostname}:5000`
        : 'https://dccdelhi.onrender.com');

export const extractGoogleDriveId = (url: string): string | null => {
    const trimmed = url.trim();
    const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) return fileMatch[1];
    const idMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]+)/);
    if (idMatch?.[1]) return idMatch[1];
    const lh3Match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
    if (lh3Match?.[1]) return lh3Match[1];
    return null;
};

export const normalizeExternalMediaUrl = (url: string): string => {
    const trimmed = url.trim();
    if (!trimmed) return '';

    // Convert Google Drive sharing / viewer / uc links to reliable Google CDN direct image URL
    const driveId = extractGoogleDriveId(trimmed);
    if (driveId) {
        return `https://lh3.googleusercontent.com/d/${driveId}=w1000`;
    }

    return trimmed;
};

export const handleMediaImageError = (
    e: SyntheticEvent<HTMLImageElement>,
    originalUrl?: string,
    fallbackText = 'No Image'
) => {
    const img = e.currentTarget;
    const step = Number(img.dataset.errStep || '0');
    const driveId = originalUrl ? extractGoogleDriveId(originalUrl) : null;

    if (driveId && step === 0) {
        img.dataset.errStep = '1';
        img.src = `https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`;
        return;
    }
    if (driveId && step === 1) {
        img.dataset.errStep = '2';
        img.src = `https://drive.google.com/uc?export=view&id=${driveId}`;
        return;
    }

    img.dataset.errStep = '3';
    img.src = `https://placehold.co/400x240/f1f5f9/64748b?text=${encodeURIComponent(fallbackText)}`;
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
