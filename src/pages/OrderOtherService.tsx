import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Hash,
  Home,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  Store,
  Upload,
  X
} from 'lucide-react';
import { toJpeg } from 'html-to-image';
import api, { getMediaUrl } from '../api/axios';
import { OtherService, OtherServiceOrder } from '../../types';
import { PaymentSection } from '../components/PaymentSection';
import { AcknowledgementReceipt } from '../components/AcknowledgementReceipt';
import { generateReceiptFromElement } from '../utils/pdfGenerator';

type Step = 'details' | 'payment' | 'success';

export const OrderOtherService: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const receiptRef = useRef<HTMLDivElement>(null);

  const [service, setService] = useState<OtherService | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>('details');
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [printTitle, setPrintTitle] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'home_delivery'>('pickup');
  const [address, setAddress] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [instructions, setInstructions] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  // Payment / Submit state
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<OtherServiceOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingJpeg, setDownloadingJpeg] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!id) return;
    let isMounted = true;
    const fetchService = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/other-services/${id}`);
        if (isMounted && res.data?.success && res.data.data) {
          const svc: OtherService = res.data.data;
          setService(svc);

          // Preselect first choice for required option groups
          const defaults: Record<string, string> = {};
          (svc.orderFormConfig?.optionGroups || []).forEach((grp) => {
            if (grp.choices && grp.choices.length > 0) {
              defaults[grp.key] = grp.choices[0];
            }
          });
          setSelectedOptions(defaults);

          const qtyList = svc.orderFormConfig?.quantityOptions;
          if (qtyList && qtyList.length > 0) {
            setQuantity(qtyList[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch other service:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchService();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const chosen: File[] = e.target.files ? Array.from(e.target.files) : [];
    const valid: File[] = [];
    for (const f of chosen) {
      if (f.size > 5 * 1024 * 1024) {
        setErrorMsg(`File "${f.name}" exceeds 5MB limit.`);
        continue;
      }
      valid.push(f);
    }
    setFiles((prev) => [...prev, ...valid].slice(0, 5));
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (deliveryType === 'home_delivery' && address.trim().length < 8) {
      setErrorMsg('Please enter complete delivery address with landmark / pincode.');
      return;
    }
    const groups = service?.orderFormConfig?.optionGroups || [];
    for (const grp of groups) {
      if (grp.required && !selectedOptions[grp.key]) {
        setErrorMsg(`Please select "${grp.label}".`);
        return;
      }
    }
    if (service?.orderFormConfig?.requireFileUpload && files.length === 0) {
      setErrorMsg('Please upload at least one photo / reference file for this order.');
      return;
    }

    setStep('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePaymentComplete = async (details: {
    transactionId: string;
    method: string;
    screenshotFile?: File | null;
  }) => {
    if (!service) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const fd = new FormData();
      fd.append('otherServiceId', String(service._id || service.id));
      fd.append('customerName', customerName.trim());
      fd.append('mobile', mobile.trim());
      fd.append('email', email.trim());
      fd.append('deliveryType', deliveryType);
      fd.append('address', address.trim());
      fd.append('quantity', String(quantity));
      fd.append('printTitle', printTitle.trim());
      fd.append('selectedOptions', JSON.stringify(selectedOptions));
      fd.append('instructions', instructions.trim());
      fd.append('amount', String(service.startingPrice || 0));
      fd.append('paymentMethod', details.method === 'cash' ? 'cash' : 'upi');
      fd.append('utrNumber', details.transactionId || '');

      files.forEach((file) => {
        fd.append('files', file);
      });
      if (details.screenshotFile) {
        fd.append('files', details.screenshotFile);
      }

      const res = await api.post('/other-services/orders', fd);
      if (res.data?.success && res.data.data) {
        setOrderResult(res.data.data);
        setStep('success');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrorMsg(res.data?.message || 'Could not submit your order.');
      }
    } catch (err: any) {
      console.error('Order submit error:', err);
      setErrorMsg(
        err.response?.data?.message || 'Failed to place order. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTracking = () => {
    if (!orderResult?.trackingId) return;
    navigator.clipboard.writeText(orderResult.trackingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPdf = async () => {
    if (!orderResult) return;
    setDownloadingPdf(true);
    try {
      await generateReceiptFromElement(receiptRef.current, orderResult.trackingId);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadJpeg = async () => {
    if (!receiptRef.current || !orderResult) return;
    setDownloadingJpeg(true);
    try {
      const dataUrl = await toJpeg(receiptRef.current, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#ffffff'
      });
      const link = document.createElement('a');
      link.download = `Order-Slip-${orderResult.trackingId}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('JPEG error:', err);
      alert('Could not download JPEG slip.');
    } finally {
      setDownloadingJpeg(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Loading Service Order Form...
        </p>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
          Service Not Found
        </h2>
        <p className="text-sm text-slate-500 mb-5">
          This service may have been removed or is currently unavailable.
        </p>
        <button
          type="button"
          onClick={() => navigate('/other-services')}
          className="px-6 py-2.5 rounded-full bg-blue-600 text-white text-xs font-black cursor-pointer"
        >
          Browse Other Services
        </button>
      </div>
    );
  }

  const formCfg = service.orderFormConfig || {};
  const currentStepNumber = step === 'details' ? 1 : step === 'payment' ? 2 : 3;

  const receiptApplication = orderResult
    ? {
        trackingId: orderResult.trackingId,
        serviceName: `${orderResult.serviceTitle} (${orderResult.categoryTag}) — Qty: ${orderResult.quantity}`,
        userDetails: {
          fullName: orderResult.customerName,
          mobile: orderResult.mobile,
          email: orderResult.email || '',
          address:
            orderResult.deliveryType === 'home_delivery'
              ? orderResult.address || 'Home Delivery'
              : 'Shop Pickup — Mangolpuri, Delhi',
          city: 'Delhi',
          state: 'Delhi',
          pincode: '110083'
        },
        paymentDetails: {
          amount: orderResult.amount,
          transactionId:
            orderResult.paymentDetails?.utrNumber ||
            (orderResult.paymentDetails?.method === 'cash' ? 'PAY AT COUNTER' : 'UPI'),
          paymentStatus: orderResult.paymentDetails?.paymentStatus || 'PENDING_VERIFICATION',
          paymentDate: orderResult.createdAt
        },
        documents: (orderResult.uploadedFiles || []).map((f) => ({
          docType: 'Order Upload',
          originalName: f.name
        })),
        createdAt: orderResult.createdAt
      }
    : null;

  return (
    <div className="min-h-screen pt-4 md:pt-6 pb-10 px-4 sm:px-6 bg-gradient-to-b from-slate-50 via-white to-blue-50/35 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 animate-in fade-in duration-500">
      <div className="max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => (step === 'payment' ? setStep('details') : navigate('/other-services'))}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-blue-600 mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {step === 'payment' ? 'Back to Order Details' : 'Back to Other Services'}
        </button>

        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#2563eb] via-[#7c3aed] to-[#ec4899] p-6 sm:p-8 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-extrabold uppercase tracking-wider mb-2">
                  {service.categoryTag} Order
                </span>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {service.title}
                </h1>
                <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-xl">
                  {service.description}
                </p>
              </div>
              {service.image && (
                <img
                  src={getMediaUrl(service.image)}
                  alt={service.title}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/40 shadow-lg shrink-0"
                />
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-white/20 flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-bold">
              <div className="flex items-center gap-2">
                <span className="text-white/75">Starting / Booking Fee:</span>
                <span className="text-base sm:text-lg font-black">₹{service.startingPrice}/-</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-white/80" />
                <span>Ready in {service.estimatedDays || '1-3 working days'}</span>
              </div>
            </div>
          </div>

          {/* Step Indicator */}
          {step !== 'success' && (
            <div className="px-6 sm:px-8 pt-6 pb-2">
              <div className="flex items-center gap-3">
                {[
                  { n: 1, label: '1. Customize & Upload' },
                  { n: 2, label: '2. Payment & Confirm' }
                ].map(({ n, label }, idx) => (
                  <React.Fragment key={n}>
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                          currentStepNumber > n
                            ? 'bg-emerald-500 text-white'
                            : currentStepNumber === n
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        {currentStepNumber > n ? <CheckCircle className="w-4 h-4" /> : n}
                      </div>
                      <span
                        className={`text-xs font-extrabold ${
                          currentStepNumber >= n
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-400'
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    {idx === 0 && (
                      <div
                        className={`flex-1 h-0.5 rounded-full ${
                          currentStepNumber > 1 ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8">
            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                {errorMsg}
              </div>
            )}

            {/* STEP 1: DETAILS & CUSTOMIZATION */}
            {step === 'details' && (
              <form onSubmit={handleProceedToPayment} className="space-y-6">
                {/* Customer Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-white/5 pb-2">
                    Contact Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        WhatsApp / Mobile Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit mobile number"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address (Optional, for digital proof copy)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="yourname@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                {/* Order Specifications */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-white/5 pb-2">
                    Design &amp; Print Specifications
                  </h3>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Heading / Text / Brand Name to Print
                    </label>
                    <input
                      type="text"
                      value={printTitle}
                      onChange={(e) => setPrintTitle(e.target.value)}
                      placeholder={
                        formCfg.customHeadingPlaceholder ||
                        'Business / Event / Person Name to Print'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  {/* Dynamic Option Groups */}
                  {(formCfg.optionGroups || []).map((grp) => (
                    <div key={grp.key}>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                        {grp.label} {grp.required && <span className="text-rose-500">*</span>}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(grp.choices || []).map((choice) => {
                          const active = selectedOptions[grp.key] === choice;
                          return (
                            <button
                              key={choice}
                              type="button"
                              onClick={() =>
                                setSelectedOptions((prev) => ({ ...prev, [grp.key]: choice }))
                              }
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-blue-400'
                              }`}
                            >
                              {choice}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {/* Quantity */}
                  {formCfg.allowQuantity !== false && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                        Quantity / Pack Size
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        {(formCfg.quantityOptions && formCfg.quantityOptions.length > 0
                          ? formCfg.quantityOptions
                          : [1, 5, 10, 25, 50]
                        ).map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => setQuantity(q)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                              quantity === q
                                ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-purple-400'
                            }`}
                          >
                            {q}
                          </button>
                        ))}
                        <div className="flex items-center gap-1.5 ml-1">
                          <span className="text-[11px] font-bold text-slate-400">Custom:</span>
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                            className="w-20 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Delivery Mode */}
                  {formCfg.allowHomeDelivery !== false && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                        Delivery / Collection Preference
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setDeliveryType('pickup')}
                          className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                            deliveryType === 'pickup'
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-500/10'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/60'
                          }`}
                        >
                          <Store className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white">
                              Shop Pickup (Free)
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Collect from Digital Cyber Cafe, Mangolpuri
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeliveryType('home_delivery')}
                          className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                            deliveryType === 'home_delivery'
                              ? 'border-pink-600 bg-pink-50/70 dark:bg-pink-500/10'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/60'
                          }`}
                        >
                          <Home className="w-5 h-5 text-pink-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white">
                              Home Delivery / WhatsApp Softcopy
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Local courier / doorstep dispatch (Delhi NCR)
                            </p>
                          </div>
                        </button>
                      </div>

                      {deliveryType === 'home_delivery' && (
                        <div className="mt-3">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                            Delivery Address <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            rows={2}
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="House No, Street, Area, Landmark & Pincode"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* File Upload */}
                  {formCfg.allowFileUpload !== false && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        {formCfg.uploadLabel || 'Upload Photo / Logo / Reference Sample'}{' '}
                        {formCfg.requireFileUpload ? (
                          <span className="text-rose-500">*</span>
                        ) : (
                          <span className="text-slate-400 font-medium">(Optional, max 5 files)</span>
                        )}
                      </label>
                      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/70 dark:bg-slate-800/40 hover:border-blue-500 transition-colors cursor-pointer">
                        <Upload className="w-6 h-6 text-blue-600 mb-1.5" />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Click to upload Image / PDF (up to 5MB each)
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*,.pdf"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>

                      {files.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {files.map((f, idx) => (
                            <div
                              key={`${f.name}-${idx}`}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-xs font-bold text-blue-800 dark:text-blue-200"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span className="max-w-[160px] truncate">{f.name}</span>
                              <button
                                type="button"
                                onClick={() => removeFile(idx)}
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Design Instructions */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Custom Instructions / Color Theme / Details
                    </label>
                    <textarea
                      rows={3}
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Write any special instructions (colors, wording, date/venue, dimensions, contact number to print, etc.)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                {/* Pricing note + Next CTA */}
                <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <p className="font-black text-slate-900 dark:text-white text-sm">
                      Booking Amount: ₹{service.startingPrice}/-
                    </p>
                    <p>Design proof is shared on WhatsApp before final printing.</p>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#2563eb] via-[#7c3aed] to-[#ec4899] hover:opacity-95 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 cursor-pointer"
                  >
                    <span>Proceed to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: PAYMENT */}
            {step === 'payment' && (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-white/10 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-black text-slate-900 dark:text-white">
                    <span className="flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-blue-600" />
                      Order Summary ({service.title})
                    </span>
                    <span>Qty: {quantity}</span>
                  </div>
                  {printTitle && (
                    <p className="text-slate-600 dark:text-slate-300">
                      Print Title: <strong>{printTitle}</strong>
                    </p>
                  )}
                  {Object.keys(selectedOptions).length > 0 && (
                    <p className="text-slate-600 dark:text-slate-300">
                      Options:{' '}
                      {Object.entries(selectedOptions)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' • ')}
                    </p>
                  )}
                  <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {deliveryType === 'home_delivery'
                      ? `Home Delivery: ${address}`
                      : 'Shop Pickup (Mangolpuri, Delhi)'}
                    {files.length > 0 ? ` • ${files.length} file(s) attached` : ''}
                  </p>
                </div>

                <PaymentSection
                  serviceName={service.title}
                  amount={service.startingPrice}
                  onPaymentComplete={handlePaymentComplete}
                  isProcessing={submitting}
                />
              </div>
            )}

            {/* STEP 3: SUCCESS RECEIPT */}
            {step === 'success' && orderResult && receiptApplication && (
              <div className="text-center py-4 animate-in zoom-in-95 duration-500 space-y-6">
                <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20">
                  <CheckCircle className="w-10 h-10 text-emerald-500 dark:text-emerald-400" />
                </div>

                <div>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                    Order Placed Successfully!
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                    Your custom order for{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {orderResult.serviceTitle}
                    </strong>{' '}
                    has been received.
                  </p>
                </div>

                <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-emerald-50 dark:from-slate-800/80 dark:to-emerald-500/10 p-4 sm:p-5 rounded-2xl border border-blue-200/60 dark:border-white/10 inline-flex flex-col sm:flex-row items-center gap-4 justify-between w-full max-w-xl shadow-sm">
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                      <Hash className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                        Order Tracking ID
                      </p>
                      <p className="text-xl sm:text-2xl font-black text-blue-700 dark:text-emerald-400 font-mono tracking-wider">
                        {orderResult.trackingId}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyTracking}
                    className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-700 text-slate-700 dark:text-white border border-slate-200 dark:border-white/10 text-xs font-black uppercase tracking-wider hover:bg-slate-50 shadow-sm cursor-pointer"
                  >
                    {copied ? '✓ Copied' : 'Copy ID'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-3 justify-center">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                    className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    {downloadingPdf ? 'Generating PDF...' : 'Download PDF Slip'}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadJpeg}
                    disabled={downloadingJpeg}
                    className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {downloadingJpeg ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                    {downloadingJpeg ? 'Saving JPEG...' : 'Download JPEG Slip'}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/track')}
                    className="px-6 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-black text-xs uppercase tracking-wider hover:bg-slate-50 cursor-pointer flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Track Order
                  </button>
                </div>

                <div className="pt-4 overflow-x-auto pb-2">
                  <AcknowledgementReceipt ref={receiptRef} application={receiptApplication} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
