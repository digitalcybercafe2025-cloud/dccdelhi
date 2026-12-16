import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Send,
  User,
  Pin,
  Minus,
  ChevronRight,
  LayoutGrid,
  ClipboardList,
  Search,
  IndianRupee,
  Phone,
  HelpCircle,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  Zap
} from 'lucide-react';
import { Application } from '../types';
import { SERVICES } from '../constants';
import api from '../src/api/axios';

interface ChatMessage {
  id: string;
  text: string;
  sender: 'bot' | 'user';
  timestamp: number;
  isWelcome?: boolean;
}

interface ChatbotProps {
  applications: Application[];
}

const getInitialMessages = (): ChatMessage[] => [
  {
    id: 'init-1',
    text: 'Hi 👋 Welcome to Digital Cyber Cafe! How can I help you today?',
    sender: 'bot',
    timestamp: Date.now(),
    isWelcome: true
  }
];

const STATUS_LABELS: Record<string, string> = {
  received: 'Received (Pending Review)',
  review: 'Under Review',
  verifying: 'Verifying Details',
  completed: 'Completed ✅',
  rejected: 'Rejected ❌'
};

const RobotAvatarSvg: React.FC<{ className?: string; idSuffix?: string }> = ({
  className = 'w-10 h-10',
  idSuffix = 'main'
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`dcc-bot-body-${idSuffix}`} x1="20" y1="14" x2="46" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="65%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id={`dcc-bot-visor-${idSuffix}`} x1="19" y1="22" x2="45" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0f172a" />
        <stop offset="100%" stopColor="#1e3a8a" />
      </linearGradient>
      <linearGradient id={`dcc-bot-headset-${idSuffix}`} x1="10" y1="24" x2="54" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </linearGradient>
    </defs>

    <path d="M32 8V13" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="32" cy="7" r="3" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />

    <rect x="9" y="23" width="6.5" height="12" rx="3.2" fill={`url(#dcc-bot-headset-${idSuffix})`} stroke="#ffffff" strokeWidth="1.2" />
    <rect x="48.5" y="23" width="6.5" height="12" rx="3.2" fill={`url(#dcc-bot-headset-${idSuffix})`} stroke="#ffffff" strokeWidth="1.2" />
    <path d="M12 24 C12 12 52 12 52 24" stroke="#60a5fa" strokeWidth="2.2" strokeLinecap="round" fill="none" />

    <rect x="14" y="14" width="36" height="27" rx="13" fill={`url(#dcc-bot-body-${idSuffix})`} stroke="#ffffff" strokeWidth="1.2" />
    <rect x="18.5" y="20" width="27" height="15" rx="7" fill={`url(#dcc-bot-visor-${idSuffix})`} />

    <ellipse cx="26.5" cy="27" rx="2.6" ry="3.2" fill="#38bdf8" />
    <ellipse cx="37.5" cy="27" rx="2.6" ry="3.2" fill="#38bdf8" />
    <circle cx="25.8" cy="25.8" r="0.9" fill="#e0f2fe" />
    <circle cx="36.8" cy="25.8" r="0.9" fill="#e0f2fe" />
    <path d="M28.5 31.2 C30.5 33 33.5 33 35.5 31.2" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />

    <path
      d="M21 43 C21 40.5 23.5 39.5 32 39.5 C40.5 39.5 43 40.5 43 43 L44.5 52.5 C44.5 55 41.5 57 32 57 C22.5 57 19.5 55 19.5 52.5 Z"
      fill={`url(#dcc-bot-body-${idSuffix})`}
      stroke="#ffffff"
      strokeWidth="1"
    />
    <circle cx="32" cy="48.5" r="3.2" fill="#38bdf8" opacity="0.9" />
    <circle cx="32" cy="48.5" r="1.4" fill="#e0f2fe" />
  </svg>
);

export const Chatbot: React.FC<ChatbotProps> = ({ applications }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPinnedWide, setIsPinnedWide] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem('mangolpuri_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Could not read chat history', e);
    }
    return getInitialMessages();
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Live synced website knowledge state
  const [liveServices, setLiveServices] = useState<any[]>(() => SERVICES);
  const [liveOtherServices, setLiveOtherServices] = useState<any[]>([]);
  const [liveSettings, setLiveSettings] = useState<any>({
    siteName: 'Digital Cyber Cafe',
    contactNumber: '9911423881',
    whatsapp: '9911423881',
    email: 'digitalcybercafe@gmail.com',
    address: 'G-663, Mangolpuri, Delhi 110083'
  });
  const [liveNotices, setLiveNotices] = useState<any[]>([]);
  const lastSyncRef = useRef<number>(0);

  const syncWebsiteKnowledge = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastSyncRef.current < 20000) return;
    lastSyncRef.current = now;

    try {
      const [svcRes, otherSvcRes, setRes, noticeRes] = await Promise.allSettled([
        api.get('/services'),
        api.get('/other-services'),
        api.get('/settings'),
        api.get('/hero/notices/active')
      ]);

      if (svcRes.status === 'fulfilled' && svcRes.value?.data?.success && Array.isArray(svcRes.value.data.data)) {
        setLiveServices(svcRes.value.data.data);
      }
      if (otherSvcRes.status === 'fulfilled' && otherSvcRes.value?.data?.success && Array.isArray(otherSvcRes.value.data.data)) {
        setLiveOtherServices(otherSvcRes.value.data.data.filter((item: any) => item.active !== false));
      }
      if (setRes.status === 'fulfilled' && setRes.value?.data?.data) {
        setLiveSettings((prev: any) => ({ ...prev, ...setRes.value.data.data }));
      }
      if (noticeRes.status === 'fulfilled' && noticeRes.value?.data?.success && Array.isArray(noticeRes.value.data.data)) {
        setLiveNotices(noticeRes.value.data.data);
      }
    } catch {
      // Keep existing synced/fallback state silently
    }
  }, []);

  useEffect(() => {
    syncWebsiteKnowledge(false);
  }, [syncWebsiteKnowledge]);

  useEffect(() => {
    if (isOpen) {
      syncWebsiteKnowledge(true);
    }
  }, [isOpen, syncWebsiteKnowledge]);

  useEffect(() => {
    try {
      sessionStorage.setItem('mangolpuri_chat_history', JSON.stringify(messages));
    } catch (e) {
      console.warn('Could not save chat history', e);
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);

  const extractTrackingId = (rawText: string): string | null => {
    const trimmed = rawText.trim();
    const patternMatch = trimmed.match(/\b([A-Za-z]{2,8}-\d{4}-[A-Za-z0-9]{4,12})\b/);
    if (patternMatch) return patternMatch[1].toUpperCase();

    const trackCmd = trimmed.match(/^track\s+(?:id\s*)?([A-Za-z0-9-]{6,30})$/i);
    if (trackCmd) return trackCmd[1].toUpperCase();

    return null;
  };

  const findMatchingService = (text: string) => {
    const lower = text.toLowerCase();
    return liveServices.find((s) => {
      const title = String(s.title || s.name || '').toLowerCase();
      if (!title) return false;
      if (lower.includes(title)) return true;
      const words = title
        .split(/\s+/)
        .filter((w: string) => w.length >= 3 && !['card', 'service', 'certificate', 'online', 'apply'].includes(w));
      return words.some(
        (w: string) =>
          lower.includes(w) ||
          (w === 'aadhar' && lower.includes('aadhaar')) ||
          (w === 'aadhaar' && lower.includes('aadhar'))
      );
    });
  };

  const findMatchingOtherService = (text: string) => {
    const lower = text.toLowerCase();
    return liveOtherServices.find((s) => {
      const title = String(s.title || '').toLowerCase();
      const tag = String(s.categoryTag || '').toLowerCase();
      if (!title) return false;
      if (lower.includes(title)) return true;
      const words = `${title} ${tag}`
        .split(/\s+/)
        .filter((w: string) => w.length >= 3 && !['card', 'service', 'services', 'design', 'online', 'order', 'printing', 'print'].includes(w));
      return words.some((w: string) => lower.includes(w));
    });
  };

  const formatServiceDocs = (svc: any): string => {
    const parts: string[] = [];
    if (svc.mandatoryDocs?.length) parts.push(`• Mandatory: ${svc.mandatoryDocs.join(', ')}`);
    if (svc.idProofs?.length) parts.push(`• ID Proof (any 1): ${svc.idProofs.join(', ')}`);
    if (svc.addressProofs?.length) parts.push(`• Address Proof (any 1): ${svc.addressProofs.join(', ')}`);
    if (svc.otherDocs?.length) parts.push(`• Other Optional: ${svc.otherDocs.join(', ')}`);
    if (parts.length === 0 && svc.requiredDocs?.length) {
      parts.push(`• Required: ${svc.requiredDocs.join(', ')}`);
    }
    return parts.join('\n');
  };

  const generateBotResponse = async (userInput: string): Promise<string> => {
    const text = userInput.trim();
    const lower = text.toLowerCase();

    await syncWebsiteKnowledge(false);

    // 1. Live Application Tracking Check
    const trackingId = extractTrackingId(text);
    if (trackingId) {
      try {
        const res = await api.get(`/applications/track/${encodeURIComponent(trackingId)}`);
        if (res.data?.success && res.data.data) {
          const app = res.data.data;
          const statusLabel = STATUS_LABELS[app.status] || String(app.status || 'Received').toUpperCase();
          const updatedAt = app.updatedAt
            ? new Date(app.updatedAt).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            : '';

          let reply = `📌 Tracking ID: ${app.trackingId}\n`;
          reply += `📄 Service: ${app.serviceName}\n`;
          if (app.userDetails?.fullName) reply += `👤 Applicant: ${app.userDetails.fullName}\n`;
          reply += `📊 Status: ${statusLabel}\n`;
          if (app.paymentDetails?.paymentStatus) {
            reply += `💳 Payment: ${app.paymentDetails.paymentStatus}${app.paymentDetails.amount ? ` (₹${app.paymentDetails.amount})` : ''}\n`;
          }
          if (updatedAt) reply += `🕒 Updated: ${updatedAt}`;
          if (app.status === 'rejected' && app.rejectionReason) {
            reply += `\n⚠️ Reason: ${app.rejectionReason}`;
          } else if (app.status === 'completed') {
            reply += `\n🎉 Your certificate/result is ready! Visit the "Tracker" page to download it.`;
          }
          return reply;
        }
      } catch (err: any) {
        if (err?.response?.status === 404) {
          return `❌ No application found for Tracking ID "${trackingId}".\nPlease check the spelling (example: AAD-2026-274520) or try the Tracker page.`;
        }
      }

      const localApp = applications.find((a) => a.trackingId?.toUpperCase() === trackingId);
      if (localApp) {
        return `📌 Tracking ID: ${localApp.trackingId}\n📄 Service: ${localApp.serviceName}\n📊 Status: ${STATUS_LABELS[localApp.status] || localApp.status}`;
      }

      return `❌ Could not find Tracking ID "${trackingId}". Please verify your ID or check on the Tracker page.`;
    }

    if (/track|status|kahan pahuncha|check application/i.test(lower)) {
      return `To track your application live, paste your Tracking ID directly (e.g. AAD-2026-274520) or open the "Tracker" page from the top menu!`;
    }

    // 2. Live Notices / Announcements
    if (/notice|update|news|announcement|offer/i.test(lower)) {
      if (liveNotices.length > 0) {
        const list = liveNotices
          .slice(0, 5)
          .map((n) => `• ${n.title || n.text || ''}`)
          .filter(Boolean)
          .join('\n');
        return `📢 Latest Announcements:\n${list}`;
      }
      return `📢 Check our Live Notices panel on the home page for the latest government updates and deadlines!`;
    }

    // 3. Specific Service Match
    const matchedService = findMatchingService(text);
    if (matchedService) {
      const title = matchedService.title || matchedService.name;
      const fee = matchedService.fee !== undefined ? `₹${matchedService.fee}` : matchedService.price || 'Check portal';
      const time = matchedService.estimatedDays || matchedService.processingTime || '5-7 working days';
      const docs = formatServiceDocs(matchedService);

      if (/doc|document|kagaz|proof|chahiye|required/i.test(lower)) {
        return `📂 Documents for ${title} (Fee: ${fee}):\n${docs || 'Visit Services → Apply Now to view document checklist.'}`;
      }
      if (/price|fee|cost|charge|kitna|paisa|rate/i.test(lower)) {
        return `💰 The fee for ${title} is ${fee} (Estimated Time: ${time}).\nYou can apply directly from the "Services" section!`;
      }
      if (/time|days|how long|kitne din|duration/i.test(lower)) {
        return `⏱️ ${title} usually takes ${time}.\nFee: ${fee}.`;
      }
      return `✅ ${title}\n• Fee: ${fee}\n• Processing Time: ${time}${docs ? `\n${docs}` : ''}\n\nGo to Services → ${title} to apply online!`;
    }

    // 3b. Specific Other Service Match or Other Services General Query
    const matchedOther = findMatchingOtherService(text);
    if (matchedOther) {
      const title = matchedOther.title;
      const price = matchedOther.startingPrice !== undefined ? `Starting ₹${matchedOther.startingPrice}` : 'Check portal';
      const time = matchedOther.estimatedDays || '1-3 working days';
      const desc = matchedOther.description ? `\n• Details: ${matchedOther.description}` : '';
      return `✨ ${title} (Other Services${matchedOther.categoryTag ? ` • ${matchedOther.categoryTag}` : ''})\n• Price: ${price}\n• Delivery Time: ${time}${desc}\n\nScroll to the "Other Services" section or visit /other-services to order!`;
    }

    if (/other\s*service|printing|invitation|flex|banner|brochure|visiting\s*card|id\s*card|lamination|poster|resume|cv/i.test(lower)) {
      if (liveOtherServices.length > 0) {
        const list = liveOtherServices
          .slice(0, 10)
          .map((s) => `• ${s.title} — Starting ₹${s.startingPrice ?? 99}`)
          .join('\n');
        return `✨ Our Other Services (Printing, Design & Custom Orders):\n${list}${liveOtherServices.length > 10 ? `\n...and ${liveOtherServices.length - 10} more!` : ''}\n\nVisit the "Other Services" section (/other-services) to customize and place an order!`;
      }
      return `✨ We also offer Printing, Design & Custom Services in our "Other Services" section (/other-services)!`;
    }

    // 4. General Required Documents
    if (/required doc|document|kagaz/i.test(lower)) {
      return `📂 Common Required Documents:\n• Aadhaar Card (with linked mobile for OTP)\n• Passport-size Photo\n• Address / DOB Proof (Electricity Bill, 10th Marksheet, Bank Passbook)\n\nType any service name (e.g. "PAN Card documents" or "Passport documents") for its exact checklist!`;
    }

    // 5. General Pricing / Charges
    if (/price|fee|cost|charge|how much|rate/i.test(lower)) {
      const priceList = liveServices.slice(0, 8).map((s) => `• ${s.title || s.name}: ₹${s.fee ?? ''}`).join('\n');
      return `💰 Current Service Charges:\n${priceList}\n\nAsk a specific service name for exact document requirements!`;
    }

    // 6. All Services List
    if (/service|what do you do|available|list|kaam/i.test(lower)) {
      if (liveServices.length > 0) {
        const list = liveServices.slice(0, 10).map((s) => `• ${s.title || s.name} — ₹${s.fee ?? ''}`).join('\n');
        const otherSummary = liveOtherServices.length > 0
          ? `\n\n✨ Other Services (${liveOtherServices.length} available, e.g. ${liveOtherServices.slice(0, 3).map((o) => o.title).join(', ')}): Check "Other Services" section (/other-services)!`
          : '';
        return `Here are our live available services:\n${list}${liveServices.length > 10 ? `\n...and ${liveServices.length - 10} more on the Services page!` : ''}${otherSummary}\n\nAsk me about any service or other service for details & timing!`;
      }
    }

    // 7. Help / FAQ
    if (/help|faq|kaise|guide/i.test(lower)) {
      return `💡 Quick Help & FAQ:\n1. Applying Online: Pick any service → Fill form & upload clear docs → Pay & get your Tracking ID.\n2. Track Status: Paste your Tracking ID here anytime.\n3. Certificate Download: Ready certificates appear on the Tracker page.\n4. Direct Help: Call or WhatsApp ${liveSettings.contactNumber || '9911423881'}.`;
    }

    // 8. Processing Time
    if (/time|days|how long|duration|processing/i.test(lower)) {
      return `⏱️ Most standard services take 3-14 working days depending on the portal/authority. Ask a specific service name (like "PAN Card time") for exact days!`;
    }

    // 9. Contact & Location
    if (/contact|number|phone|call|whatsapp|where|location|address|email|support/i.test(lower)) {
      return `📍 Address: ${liveSettings.address || 'G-663, Mangolpuri, Delhi 110083'}\n📞 Phone / WhatsApp: ${liveSettings.contactNumber || liveSettings.whatsapp || '9911423881'}\n✉️ Email: ${liveSettings.email || 'digitalcybercafe@gmail.com'}`;
    }

    // 10. Applying Guidance
    if (/apply|need|create|banwana|form/i.test(lower)) {
      return `Applying is super easy:\n1. Go to the "Services" tab and pick your service.\n2. Fill details & upload documents.\n3. Complete payment & enter UTR.\n4. Download your official Acknowledgement Slip immediately!`;
    }

    // 11. Greeting
    if (/^(hi|hello|hey|namaste|hii|hy)\b/i.test(lower)) {
      return `Hello! 👋 Welcome to ${liveSettings.siteName || 'Digital Cyber Cafe'}. Ask me about any Service, Other Services (Printing/Design), fees, required documents, or paste your Tracking ID to check live status!`;
    }

    return `I can help you with:\n• Live Services & Other Services list, fees & required documents\n• Tracking your application (paste Tracking ID like AAD-2026-274520)\n• Cafe address & contact details\n\nChoose a Quick Action below or type your question!`;
  };

  const processInput = async (textToProcess: string) => {
    if (!textToProcess.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      text: textToProcess,
      sender: 'user',
      timestamp: Date.now()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const [responseText] = await Promise.all([
        generateBotResponse(textToProcess),
        new Promise((resolve) => setTimeout(resolve, 420))
      ]);

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        sender: 'bot',
        timestamp: Date.now()
      };

      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = () => {
    processInput(input);
  };

  const handleResetChat = () => {
    const fresh = getInitialMessages();
    setMessages(fresh);
    sessionStorage.setItem('mangolpuri_chat_history', JSON.stringify(fresh));
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const quickActions = [
    {
      label: 'View Services',
      icon: LayoutGrid,
      boxBg: 'bg-blue-100/90 dark:bg-blue-500/20 text-blue-600 dark:text-sky-400',
      cardBg: 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-100 dark:border-blue-500/20 hover:border-blue-300'
    },
    {
      label: 'Required Documents',
      icon: ClipboardList,
      boxBg: 'bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
      cardBg: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-500/20 hover:border-emerald-300'
    },
    {
      label: 'Track Application',
      icon: Search,
      boxBg: 'bg-rose-100/90 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400',
      cardBg: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-100 dark:border-rose-500/20 hover:border-rose-300'
    },
    {
      label: 'Service Charges',
      icon: IndianRupee,
      boxBg: 'bg-amber-100/90 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400',
      cardBg: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-100 dark:border-amber-500/20 hover:border-amber-300'
    },
    {
      label: 'Contact Support',
      icon: Phone,
      boxBg: 'bg-purple-100/90 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400',
      cardBg: 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-100 dark:border-purple-500/20 hover:border-purple-300'
    },
    {
      label: 'Help / FAQ',
      icon: HelpCircle,
      boxBg: 'bg-sky-100/90 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400',
      cardBg: 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-100 dark:border-sky-500/20 hover:border-sky-300'
    }
  ];

  return (
    <div className="fixed bottom-24 right-3 sm:right-4 md:bottom-8 md:right-8 z-[150]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`absolute bottom-16 md:bottom-20 right-0 ${
              isPinnedWide ? 'w-[calc(100vw-24px)] sm:w-[410px] h-[590px]' : 'w-[calc(100vw-24px)] sm:w-[365px] h-[545px]'
            } max-h-[82vh] bg-white dark:bg-slate-900 rounded-3xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.3)] border border-slate-200/80 dark:border-white/10 flex flex-col overflow-hidden origin-bottom-right transition-all duration-300`}
          >
            {/* ── 1. HEADER WITH ROBOT AVATAR & WAVE ACCENT ── */}
            <div className="relative bg-gradient-to-r from-[#003380] via-[#1d64f2] to-[#3b82f6] text-white px-4 pt-3.5 pb-4 shrink-0 overflow-hidden">
              {/* Decorative soft header wave at bottom edge */}
              <div className="pointer-events-none absolute -bottom-1 left-0 right-0 h-2 bg-gradient-to-r from-sky-300 via-amber-300 to-rose-500 opacity-85" />
              <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/10 blur-xl" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0 shadow-md">
                    <RobotAvatarSvg className="w-9 h-9" idSuffix="hdr" />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[9px] font-black tracking-wide">
                      <span>AI Seva Assistant</span>
                      <Sparkles className="w-2.5 h-2.5" />
                    </span>
                    <h3 className="font-black text-sm sm:text-[15px] tracking-tight truncate leading-tight mt-0.5">
                      {liveSettings.siteName || 'Digital Cyber Cafe'}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-blue-100/95">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="uppercase tracking-wider">LIVE SYNCED</span>
                      <span className="opacity-60">|</span>
                      <span>Online</span>
                    </div>
                  </div>
                </div>

                {/* Top Right Action Buttons: Pin, Minimize, Close */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPinnedWide((p) => !p)}
                    title={isPinnedWide ? 'Compact Size' : 'Expand Size'}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      isPinnedWide ? 'bg-white text-blue-700' : 'bg-white/15 hover:bg-white/25 text-white'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Minimize"
                    className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Close"
                    className="w-7 h-7 rounded-lg bg-white/15 hover:bg-rose-500 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* ── 2. MESSAGES + WELCOME CARD + QUICK ACTIONS ── */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scroll bg-gradient-to-b from-slate-50/90 to-white dark:from-slate-900/70 dark:to-slate-950"
            >
              {messages.map((msg) => {
                if (msg.isWelcome) {
                  return (
                    <div key={msg.id} className="space-y-1">
                      <div className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-slate-800 border border-blue-200/70 dark:border-white/10 flex items-center justify-center shrink-0 shadow-xs mt-1">
                          <RobotAvatarSvg className="w-6 h-6" idSuffix="msg" />
                        </div>

                        <div className="flex-1 rounded-2xl bg-white dark:bg-slate-800/95 border border-slate-200/80 dark:border-white/10 p-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[13px] font-bold text-slate-800 dark:text-white leading-snug">
                                Hi 👋 Welcome to{' '}
                                <span className="text-[#1d64f2] dark:text-sky-400 font-black">
                                  Digital Cyber Cafe!
                                </span>
                              </p>
                              <p className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-300 mt-1">
                                How can I help you today?
                              </p>
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-400/20 text-[#1d64f2] dark:text-sky-400 flex items-center justify-center shrink-0">
                              <ClipboardList className="w-5 h-5" />
                            </div>
                          </div>

                          <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-100 dark:border-white/5 space-y-1.5">
                            {[
                              'Ask about any service (e.g. PAN, Aadhaar)',
                              'Know required documents & fees',
                              'Track your application (e.g. AAD-2026-274520)'
                            ].map((item, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      <p className="text-[9.5px] font-bold text-slate-400 ml-10">{formatTime(msg.timestamp)}</p>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div className={`max-w-[88%] flex gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
                          msg.sender === 'user'
                            ? 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-sky-300'
                            : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10'
                        }`}
                      >
                        {msg.sender === 'user' ? (
                          <User className="w-3.5 h-3.5" />
                        ) : (
                          <RobotAvatarSvg className="w-5 h-5" idSuffix={`m-${msg.id}`} />
                        )}
                      </div>
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-[11.5px] sm:text-xs font-medium leading-relaxed whitespace-pre-wrap shadow-xs ${
                          msg.sender === 'user'
                            ? 'bg-gradient-to-r from-[#003380] to-[#1d64f2] text-white rounded-tr-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-sm border border-slate-200/80 dark:border-white/10'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                    <span className={`text-[9px] text-slate-400 mt-1 font-bold ${msg.sender === 'user' ? 'mr-9' : 'ml-9'}`}>
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="flex gap-2">
                    <div className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 flex items-center justify-center shadow-xs">
                      <RobotAvatarSvg className="w-5 h-5" idSuffix="typing" />
                    </div>
                    <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 flex items-center gap-1 rounded-tl-sm shadow-xs">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" />
                    </div>
                  </div>
                </div>
              )}

              {/* ── 3. QUICK ACTIONS 2-COLUMN GRID ── */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1 mx-auto">
                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    <span className="text-xs font-black text-slate-800 dark:text-white tracking-tight">
                      Quick Actions
                    </span>
                  </div>
                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleResetChat}
                      title="Reset Chat"
                      className="text-[10px] font-bold text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {quickActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => processInput(act.label)}
                        disabled={isTyping}
                        className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border transition-all text-left cursor-pointer disabled:opacity-50 hover:shadow-xs active:scale-[0.98] ${act.cardBg}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${act.boxBg}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[10.5px] sm:text-[11px] font-extrabold text-slate-800 dark:text-slate-100 truncate">
                            {act.label}
                          </span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── 4. INPUT BAR & SECURITY FOOTER ── */}
            <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-white/10 shrink-0 space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-2"
              >
                <div className="flex-1 flex items-center bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200/90 dark:border-white/10 px-3 py-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 transition-all">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask your question or paste Tracking ID..."
                    className="flex-1 min-w-0 bg-transparent py-1 text-xs font-semibold outline-none text-slate-800 dark:text-white placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  aria-label="Send message"
                  className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0044cc] via-[#6366f1] to-[#ec4899] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-md shadow-indigo-500/25 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              <div className="flex items-center justify-center gap-2 py-1 px-2.5 rounded-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Your data is safe &amp; private</span>
                <span className="opacity-40">|</span>
                <span>Quick &amp; Accurate Support</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close Assistant' : 'Open Seva Assistant'}
        className={`relative w-13 h-13 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-[0_10px_28px_rgba(29,100,242,0.42)] transition-all duration-500 cursor-pointer ${
          isOpen
            ? 'bg-red-500 rotate-90 border-2 border-white/30 text-white'
            : 'bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-700 border-2 border-white/70 dark:border-sky-300/40'
        }`}
      >
        {isOpen ? (
          <X className="w-5 h-5 md:w-7 md:h-7" />
        ) : (
          <RobotAvatarSvg className="w-10 h-10 md:w-12 md:h-12 drop-shadow-[0_4px_8px_rgba(2,11,45,0.35)]" idSuffix="fab" />
        )}
        {!isOpen && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-black text-white shadow-md animate-bounce">
            1
          </span>
        )}
      </motion.button>
    </div>
  );
};
