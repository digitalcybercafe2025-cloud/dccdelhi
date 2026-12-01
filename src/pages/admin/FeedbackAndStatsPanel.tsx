import React, { useState, useEffect, useCallback } from 'react';
import api, { getMediaUrl } from '../../api/axios';
import {
  Link2,
  Copy,
  Check,
  Plus,
  Trash2,
  ExternalLink,
  Share2,
  Star,
  Globe,
  Lock,
  Sliders,
  Users,
  Zap,
  MessageSquare,
  Save,
  Eye,
  EyeOff,
  RefreshCw,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

interface QuestionItem {
  id: string;
  label: string;
  type: 'chips' | 'text' | 'rating';
  options: string[];
  required: boolean;
  placeholder: string;
}

interface FeedbackAndStatsPanelProps {
  activeSubTab: 'links' | 'feedbacks' | 'stats';
  tSettings: any;
  setTSettings: React.Dispatch<React.SetStateAction<any>>;
  onSaveSettings: (overrideSettings?: any) => Promise<void>;
  onRefreshTestimonials: () => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold outline-none focus:border-indigo-400 transition-colors';
const labelCls = 'text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5';

export const FeedbackAndStatsPanel: React.FC<FeedbackAndStatsPanelProps> = ({
  activeSubTab,
  tSettings,
  setTSettings,
  onSaveSettings,
  onRefreshTestimonials
}) => {
  const [loading, setLoading] = useState(true);
  const [formState, setFormState] = useState({
    title: 'Share Your Experience',
    subtitle: 'Digital Cyber Cafe • Quick Customer Feedback',
    questions: [] as QuestionItem[],
    autoPublishWebsiteReviews: true,
    allowPhotoUpload: true,
    askWebsitePermission: true
  });
  const [links, setLinks] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [liveStats, setLiveStats] = useState<any>(null);

  const [newLink, setNewLink] = useState({ label: '', prefillName: '', prefillService: '' });
  const [creatingLink, setCreatingLink] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [formSavedMsg, setFormSavedMsg] = useState(false);
  const [savingStats, setSavingStats] = useState(false);
  const [statsSavedMsg, setStatsSavedMsg] = useState(false);

  const fetchFeedbackOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, statsRes] = await Promise.allSettled([
        api.get('/feedback/admin/overview'),
        api.get('/stats/public')
      ]);

      if (overviewRes.status === 'fulfilled' && overviewRes.value?.data?.data) {
        const d = overviewRes.value.data.data;
        if (d.form) {
          setFormState({
            title: d.form.title || 'Share Your Experience',
            subtitle: d.form.subtitle || 'Digital Cyber Cafe • Quick Customer Feedback',
            questions: Array.isArray(d.form.questions) ? d.form.questions : [],
            autoPublishWebsiteReviews: d.form.autoPublishWebsiteReviews !== false,
            allowPhotoUpload: d.form.allowPhotoUpload !== false,
            askWebsitePermission: d.form.askWebsitePermission !== false
          });
        }
        setLinks(d.links || []);
        setSubmissions(d.submissions || []);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value?.data?.data) {
        setLiveStats(statsRes.value.data.data);
      }
    } catch (err) {
      console.error('Failed to load feedback & stats overview', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeedbackOverview();
  }, [fetchFeedbackOverview]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLink.label.trim()) return;
    setCreatingLink(true);
    try {
      await api.post('/feedback/admin/links', newLink);
      setNewLink({ label: '', prefillName: '', prefillService: '' });
      fetchFeedbackOverview();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to create link');
    } finally {
      setCreatingLink(false);
    }
  };

  const handleToggleLink = async (id: string) => {
    try {
      await api.patch(`/feedback/admin/links/${id}/toggle`);
      fetchFeedbackOverview();
    } catch {
      alert('Failed to update link status');
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (!confirm('Delete this shareable review link?')) return;
    try {
      await api.delete(`/feedback/admin/links/${id}`);
      fetchFeedbackOverview();
    } catch {
      alert('Failed to delete link');
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingForm(true);
    setFormSavedMsg(false);
    try {
      await api.put('/feedback/admin/form', formState);
      setFormSavedMsg(true);
      setTimeout(() => setFormSavedMsg(false), 1800);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save feedback form');
    } finally {
      setSavingForm(false);
    }
  };

  const addQuestion = () => {
    setFormState((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          id: `q_${Date.now()}`,
          label: 'New Question',
          type: 'chips',
          options: ['Option 1', 'Option 2'],
          required: false,
          placeholder: ''
        }
      ]
    }));
  };

  const updateQuestion = (index: number, patch: Partial<QuestionItem>) => {
    setFormState((prev) => {
      const next = [...prev.questions];
      next[index] = { ...next[index], ...patch };
      return { ...prev, questions: next };
    });
  };

  const moveQuestion = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= formState.questions.length) return;
    setFormState((prev) => {
      const next = [...prev.questions];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return { ...prev, questions: next };
    });
  };

  const removeQuestion = (index: number) => {
    setFormState((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index)
    }));
  };

  const handleToggleSubmissionPublish = async (id: string) => {
    try {
      await api.patch(`/feedback/admin/submissions/${id}/publish`);
      fetchFeedbackOverview();
      onRefreshTestimonials();
    } catch {
      alert('Failed to update review visibility');
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!confirm('Delete this customer feedback submission?')) return;
    try {
      await api.delete(`/feedback/admin/submissions/${id}`);
      fetchFeedbackOverview();
    } catch {
      alert('Failed to delete submission');
    }
  };

  const handleSaveStatsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStats(true);
    setStatsSavedMsg(false);
    try {
      await onSaveSettings(tSettings);
      const res = await api.get('/stats/public');
      if (res.data?.data) setLiveStats(res.data.data);
      setStatsSavedMsg(true);
      setTimeout(() => setStatsSavedMsg(false), 1800);
    } finally {
      setSavingStats(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const directReviewUrl = `${origin}/review`;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 bg-white rounded-3xl border border-slate-100">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  /* ── TAB: REVIEW LINKS & FORM QUESTIONS BUILDER ── */
  if (activeSubTab === 'links') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Shareable Links Generator */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">
                  Customer Review Links
                </h3>
                <p className="text-[11px] font-bold text-slate-400">
                  Google-Review style form link share karein
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase">
                {links.length} Links
              </span>
            </div>

            {/* Universal Quick Link */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">
                  Direct Universal Review Link
                </span>
                <a
                  href={directReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
                >
                  <span>Open</span>
                  <ExternalLink size={11} />
                </a>
              </div>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={directReviewUrl}
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-indigo-100 text-[11px] font-bold text-slate-700 outline-none"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(directReviewUrl, 'direct')}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black flex items-center gap-1 transition-colors"
                >
                  {copiedId === 'direct' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedId === 'direct' ? 'Copied' : 'Copy'}</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Namaste! Digital Cyber Cafe par apna feedback & rating dene ke liye is link par click karein: ${directReviewUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                  title="Share on WhatsApp"
                >
                  <Share2 size={14} />
                </a>
              </div>
            </div>

            {/* Create Custom Personalized Link */}
            <form onSubmit={handleCreateLink} className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                Create Custom Tracking Link
              </p>
              <div>
                <label className={labelCls}>Link Label / Campaign *</label>
                <input
                  required
                  value={newLink.label}
                  onChange={(e) => setNewLink((p) => ({ ...p, label: e.target.value }))}
                  placeholder="e.g. PAN Card Customer Desk / WhatsApp Desk"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>Prefill Customer (Opt.)</label>
                  <input
                    value={newLink.prefillName}
                    onChange={(e) => setNewLink((p) => ({ ...p, prefillName: e.target.value }))}
                    placeholder="e.g. Amit Kumar"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Prefill Service (Opt.)</label>
                  <input
                    value={newLink.prefillService}
                    onChange={(e) => setNewLink((p) => ({ ...p, prefillService: e.target.value }))}
                    placeholder="e.g. Aadhaar Update"
                    className={inputCls}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creatingLink}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all disabled:opacity-60"
              >
                <Plus size={14} />
                <span>{creatingLink ? 'Generating...' : 'Generate Shareable Link'}</span>
              </button>
            </form>

            {/* Generated Links List */}
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {links.map((lk) => {
                const url = `${origin}/review/${lk.token}`;
                return (
                  <div
                    key={lk._id}
                    className={`p-3 rounded-2xl border transition-all ${
                      lk.active ? 'bg-slate-50/70 border-slate-200/80' : 'bg-slate-50/40 border-rose-100 opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-800 truncate">{lk.label}</p>
                        <p className="text-[10px] font-bold text-slate-400 truncate mt-0.5">
                          {lk.submissionsCount || 0} Responses
                          {lk.prefillService ? ` • ${lk.prefillService}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleLink(lk._id)}
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                          lk.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {lk.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <span className="flex-1 text-[10px] font-mono text-indigo-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 truncate">
                        {url}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(url, lk._id)}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-600"
                        title="Copy Link"
                      >
                        {copiedId === lk._id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Namaste${lk.prefillName ? ` ${lk.prefillName}` : ''}! Digital Cyber Cafe par apna quick review dene ke liye is link par click karein: ${url}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                        title="WhatsApp Share"
                      >
                        <Share2 size={13} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(lk._id)}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600"
                        title="Delete Link"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Form Questions & Behavior Builder */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSaveForm} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">
                  Review Form & Custom Questions Builder
                </h3>
                <p className="text-[11px] font-bold text-slate-400">
                  Customer ke form me dikhne wale 2–4 questions aur rules customize karein
                </p>
              </div>
              <button
                type="submit"
                disabled={savingForm}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm disabled:opacity-60"
              >
                {formSavedMsg ? <Check size={14} /> : <Save size={14} />}
                <span>{savingForm ? 'Saving...' : formSavedMsg ? 'Saved!' : 'Save Form'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Form Heading</label>
                <input
                  value={formState.title}
                  onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Form Subtitle</label>
                <input
                  value={formState.subtitle}
                  onChange={(e) => setFormState((p) => ({ ...p, subtitle: e.target.value }))}
                  className={inputCls}
                />
              </div>
            </div>

            {/* Behavior Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setFormState((p) => ({ ...p, autoPublishWebsiteReviews: !p.autoPublishWebsiteReviews }))
                }
                className={`p-3 rounded-2xl border text-left transition-all ${
                  formState.autoPublishWebsiteReviews
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <p className="text-[11px] font-black">Auto-Publish "Yes" Reviews</p>
                <p className="text-[10px] font-semibold opacity-80 mt-0.5">
                  {formState.autoPublishWebsiteReviews ? 'Direct Live on Website' : 'Wait for Admin Approval'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFormState((p) => ({ ...p, allowPhotoUpload: !p.allowPhotoUpload }))}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  formState.allowPhotoUpload
                    ? 'bg-indigo-50/70 border-indigo-200 text-indigo-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <p className="text-[11px] font-black">Customer Photo Upload</p>
                <p className="text-[10px] font-semibold opacity-80 mt-0.5">
                  {formState.allowPhotoUpload ? 'Allowed (Optional)' : 'Disabled'}
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFormState((p) => ({ ...p, askWebsitePermission: !p.askWebsitePermission }))
                }
                className={`p-3 rounded-2xl border text-left transition-all ${
                  formState.askWebsitePermission
                    ? 'bg-blue-50/70 border-blue-200 text-blue-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <p className="text-[11px] font-black">Ask Website Permission</p>
                <p className="text-[10px] font-semibold opacity-80 mt-0.5">
                  {formState.askWebsitePermission ? 'Yes/No Option Active' : 'Private Only'}
                </p>
              </button>
            </div>

            {/* Questions List */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                  Questions ({formState.questions.length})
                </span>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-indigo-600 text-[11px] font-black flex items-center gap-1"
                >
                  <Plus size={13} />
                  <span>Add Question</span>
                </button>
              </div>

              {formState.questions.map((q, idx) => (
                <div key={q.id} className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black text-indigo-600 uppercase">Question #{idx + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveQuestion(idx, -1)}
                        className="p-1 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(idx, 1)}
                        className="p-1 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQuestion(idx)}
                        className="p-1 rounded-lg bg-white border border-slate-200 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-7">
                      <input
                        value={q.label}
                        onChange={(e) => updateQuestion(idx, { label: e.target.value })}
                        placeholder="Question text..."
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={q.type}
                        onChange={(e) => updateQuestion(idx, { type: e.target.value as any })}
                        className={inputCls}
                      >
                        <option value="chips">Quick Options (Chips)</option>
                        <option value="text">Text Answer</option>
                        <option value="rating">Mini Star Rating</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-center">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) => updateQuestion(idx, { required: e.target.checked })}
                          className="rounded text-indigo-600"
                        />
                        <span>Required</span>
                      </label>
                    </div>
                  </div>

                  {q.type === 'chips' && (
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">
                        Options (comma-separated)
                      </label>
                      <input
                        value={(q.options || []).join(', ')}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            options: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                          })
                        }
                        placeholder="PAN Card, Aadhaar Update, Certificate..."
                        className={inputCls}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>
    );
  }

  /* ── TAB: SUBMITTED CUSTOMER FEEDBACKS INBOX ── */
  if (activeSubTab === 'feedbacks') {
    return (
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">
              Customer Feedback Submissions ({submissions.length})
            </h3>
            <p className="text-[11px] font-bold text-slate-400">
              Link se aaye sabhi public aur private reviews yahan dikhte hain
            </p>
          </div>
          <button
            type="button"
            onClick={fetchFeedbackOverview}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 self-start"
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
        </div>

        {submissions.length === 0 ? (
          <div className="text-center py-14 text-slate-400 text-xs font-bold uppercase tracking-wider">
            Abhi tak koi link-based feedback submit nahi hua hai. Review link share karein!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {submissions.map((sub) => (
              <div
                key={sub._id}
                className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {sub.photo ? (
                        <img
                          src={getMediaUrl(sub.photo)}
                          alt={sub.customerName}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-sm shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm shrink-0">
                          {(sub.customerName || 'C')[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-800 truncate">{sub.customerName}</p>
                        <p className="text-[10px] font-bold text-slate-400 truncate">
                          {sub.customerRole} • {new Date(sub.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={12}
                          className={
                            i < (sub.rating || 5)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-200 fill-slate-200'
                          }
                        />
                      ))}
                    </div>
                  </div>

                  {sub.remark && (
                    <p className="text-xs text-slate-700 font-semibold italic bg-white p-2.5 rounded-xl border border-slate-100">
                      "{sub.remark}"
                    </p>
                  )}

                  {Array.isArray(sub.answers) && sub.answers.length > 0 && (
                    <div className="space-y-1 text-[11px]">
                      {sub.answers.map((a: any, i: number) => (
                        <div key={i} className="flex items-start justify-between gap-2 text-slate-600">
                          <span className="font-bold text-slate-500">{a.label}:</span>
                          <span className="font-extrabold text-slate-800 text-right">{a.answer || '—'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/70">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                      sub.status === 'published'
                        ? 'bg-emerald-100 text-emerald-700'
                        : sub.status === 'pending'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {sub.status === 'published' ? <Globe size={11} /> : <Lock size={11} />}
                    <span>
                      {sub.status === 'published'
                        ? 'Live on Website'
                        : sub.status === 'pending'
                        ? 'Pending Approval'
                        : 'Private Feedback'}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleSubmissionPublish(sub._id)}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-colors ${
                        sub.status === 'published'
                          ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {sub.status === 'published' ? 'Hide from Website' : 'Publish to Website'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubmission(sub._id)}
                      className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ── TAB: LIVE FOOTER STATS & TESTIMONIAL CAROUSEL CONTROLS ── */
  const actual = liveStats?.actual || {};
  const display = liveStats?.display || {};

  return (
    <form onSubmit={handleSaveStatsConfig} className="space-y-5">
      {/* Live Actual vs Display Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Happy Customers</p>
            <p className="text-xl font-black text-slate-900">
              {(display.happyCustomers ?? actual.happyCustomers ?? 0).toLocaleString('en-IN')}+
            </p>
            <p className="text-[10px] font-bold text-emerald-600">
              Actual DB Count: {actual.happyCustomers ?? 0} ({actual.applicationsCount ?? 0} apps +{' '}
              {(actual.activeReviewsCount ?? 0) + (actual.privateFeedbacksCount ?? 0)} reviews)
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
            <Star size={20} className="fill-amber-400" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Average Rating</p>
            <p className="text-xl font-black text-slate-900">
              {(display.avgRating ?? actual.avgRating ?? 5.0).toFixed(1)}/5
            </p>
            <p className="text-[10px] font-bold text-amber-600">
              Actual Avg: {(actual.avgRating ?? 5.0).toFixed(1)}/5 ({actual.totalRatingsCount ?? 0} ratings)
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Zap size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live on Website</p>
            <p className="text-xl font-black text-slate-900">
              {(display.liveCount ?? actual.liveVisitors ?? 1).toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] font-bold text-indigo-600">
              Active Visitors: {actual.liveVisitors ?? 1} • Live Reviews: {actual.activeReviewsCount ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Footer Live Stats Pill Control */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sliders size={16} className="text-indigo-600" />
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">
                Footer Live Trust Stats Control
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setTSettings((s: any) => ({ ...s, footerStatsEnabled: !s.footerStatsEnabled }))}
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase flex items-center gap-1 ${
                tSettings.footerStatsEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {tSettings.footerStatsEnabled ? <Eye size={12} /> : <EyeOff size={12} />}
              <span>{tSettings.footerStatsEnabled ? 'Visible on Footer' : 'Hidden'}</span>
            </button>
          </div>

          <div>
            <label className={labelCls}>Calculation Mode</label>
            <select
              value={tSettings.footerStatsMode || 'live'}
              onChange={(e) => setTSettings((s: any) => ({ ...s, footerStatsMode: e.target.value }))}
              className={inputCls}
            >
              <option value="live">100% Pure Actual Live Data (Auto-Calculated)</option>
              <option value="hybrid">Actual Live Data + Base Offset (Offline + Live Auto-Increment)</option>
              <option value="custom">Custom Manual Values (Full Override)</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>"Live on website" Tracks What?</label>
            <select
              value={tSettings.liveCountSource || 'visitors'}
              onChange={(e) => setTSettings((s: any) => ({ ...s, liveCountSource: e.target.value }))}
              className={inputCls}
            >
              <option value="visitors">Real-Time Active Website Visitors (Live Heartbeat)</option>
              <option value="reviews">Live Published Reviews Count</option>
            </select>
          </div>

          {tSettings.footerStatsMode === 'hybrid' && (
            <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-indigo-50/50 border border-indigo-100">
              <div>
                <label className={labelCls}>Happy Base (+)</label>
                <input
                  type="number"
                  min={0}
                  value={tSettings.happyCustomersBase ?? 0}
                  onChange={(e) => setTSettings((s: any) => ({ ...s, happyCustomersBase: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Rating (0=Auto)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={5}
                  value={tSettings.avgRatingCustom ?? 0}
                  onChange={(e) => setTSettings((s: any) => ({ ...s, avgRatingCustom: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Live Base (+)</label>
                <input
                  type="number"
                  min={0}
                  value={tSettings.liveCountBase ?? 0}
                  onChange={(e) => setTSettings((s: any) => ({ ...s, liveCountBase: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {tSettings.footerStatsMode === 'custom' && (
            <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-amber-50/50 border border-amber-100">
              <div>
                <label className={labelCls}>Happy Count</label>
                <input
                  type="number"
                  min={0}
                  value={tSettings.happyCustomersCustom ?? 0}
                  onChange={(e) => setTSettings((s: any) => ({ ...s, happyCustomersCustom: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Avg Rating</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={5}
                  value={tSettings.avgRatingCustom ?? 4.8}
                  onChange={(e) => setTSettings((s: any) => ({ ...s, avgRatingCustom: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Live Count</label>
                <input
                  type="number"
                  min={0}
                  value={tSettings.liveCountCustom ?? 0}
                  onChange={(e) => setTSettings((s: any) => ({ ...s, liveCountCustom: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* Individual Metric Visibility Toggles */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { key: 'happyCustomersVisible', label: 'Happy Customers' },
              { key: 'avgRatingVisible', label: 'Avg Rating' },
              { key: 'liveCountVisible', label: 'Live Count' }
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTSettings((s: any) => ({ ...s, [item.key]: !s[item.key] }))}
                className={`py-2 px-2.5 rounded-xl border text-[10px] font-black transition-all ${
                  tSettings[item.key] !== false
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                {tSettings[item.key] !== false ? '✓ ' : '✕ '}
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Testimonial Section Slider & Auto-Play Controls */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <MessageSquare size={16} className="text-indigo-600" />
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">
              Testimonial Slider Controls (Admin Only)
            </h3>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <p className="font-bold text-xs text-slate-800">Website Auto-Play</p>
              <p className="text-[10px] text-slate-400 font-medium">
                Public website par button hidden hai — yahan se Auto-Play ON/OFF karein
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTSettings((s: any) => ({ ...s, testimonialAutoplay: !s.testimonialAutoplay }))}
              className={`w-11 h-6 rounded-full transition-colors p-1 flex items-center ${
                tSettings.testimonialAutoplay ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Rotation Speed</label>
              <select
                value={tSettings.testimonialInterval || 5}
                onChange={(e) => setTSettings((s: any) => ({ ...s, testimonialInterval: Number(e.target.value) }))}
                className={inputCls}
              >
                <option value={3}>3 Seconds (Fast)</option>
                <option value={5}>5 Seconds (Recommended)</option>
                <option value={8}>8 Seconds (Relaxed)</option>
                <option value={10}>10 Seconds (Slow)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Desktop Grid Layout</label>
              <select
                value={tSettings.testimonialCardsDesktop || 8}
                onChange={(e) =>
                  setTSettings((s: any) => ({ ...s, testimonialCardsDesktop: Number(e.target.value) }))
                }
                className={inputCls}
              >
                <option value={8}>8 Cards (4 × 2 Rows)</option>
                <option value={4}>4 Cards (4 × 1 Row)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Card Animation Style</label>
              <select
                value={tSettings.testimonialAnimation || 'fade-pop'}
                onChange={(e) => setTSettings((s: any) => ({ ...s, testimonialAnimation: e.target.value }))}
                className={inputCls}
              >
                <option value="fade-pop">Fade & Pop (Disappear → Appear)</option>
                <option value="zoom">Zoom Pop-Up</option>
                <option value="flip">3D Flip Reveal</option>
                <option value="cascade">Cascade Float Up</option>
                <option value="mixed">Mixed Stylish (Auto-Vary)</option>
                <option value="slide">Classic Horizontal Slide</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Animation Speed</label>
              <select
                value={tSettings.testimonialAnimationSpeed || 'normal'}
                onChange={(e) => setTSettings((s: any) => ({ ...s, testimonialAnimationSpeed: e.target.value }))}
                className={inputCls}
              >
                <option value="slow">Slow & Graceful</option>
                <option value="normal">Normal (Recommended)</option>
                <option value="fast">Fast & Snappy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Min Star Filter</label>
              <select
                value={tSettings.testimonialMinRating || 4}
                onChange={(e) => setTSettings((s: any) => ({ ...s, testimonialMinRating: Number(e.target.value) }))}
                className={inputCls}
              >
                <option value={1}>All Ratings (1–5 Stars)</option>
                <option value={3}>3 Stars & Above</option>
                <option value={4}>4 & 5 Stars Only</option>
                <option value={5}>5 Stars Only</option>
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setTSettings((s: any) => ({ ...s, testimonialStagger: !(s.testimonialStagger !== false) }))
                }
                className={`flex-1 py-2.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all ${
                  tSettings.testimonialStagger !== false
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
                title="Animate cards one-by-one in sequence"
              >
                {tSettings.testimonialStagger !== false ? '✓ Stagger' : 'Stagger OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setTSettings((s: any) => ({ ...s, testimonialShowAvatar: !s.testimonialShowAvatar }))
                }
                className={`flex-1 py-2.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all ${
                  tSettings.testimonialShowAvatar
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {tSettings.testimonialShowAvatar ? '✓ Photos' : 'Photos OFF'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingStats}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {statsSavedMsg ? <Check size={15} /> : <Save size={15} />}
            <span>{savingStats ? 'Saving Controls...' : statsSavedMsg ? 'Controls Saved!' : 'Save All Website & Footer Controls'}</span>
          </button>
        </div>
      </div>
    </form>
  );
};
