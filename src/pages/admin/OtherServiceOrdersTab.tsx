import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle,
  Download,
  Eye,
  FileText,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import api, { getMediaUrl } from '../../api/axios';
import { OtherServiceOrder } from '../../../types';

const ORDER_STATUS_STYLES: Record<string, string> = {
  received: 'bg-blue-50 text-blue-600 border-blue-100',
  designing: 'bg-purple-50 text-purple-600 border-purple-100',
  printing: 'bg-amber-50 text-amber-600 border-amber-100',
  ready: 'bg-sky-50 text-sky-600 border-sky-100',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  rejected: 'bg-rose-50 text-rose-600 border-rose-100'
};

const ORDER_STATUS_LABELS: Record<string, string> = {
  received: 'Received',
  designing: 'Designing',
  printing: 'Printing / Processing',
  ready: 'Ready for Pickup',
  completed: 'Completed',
  rejected: 'Rejected'
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PENDING_VERIFICATION: 'bg-amber-50 text-amber-700',
  PAYMENT_PENDING: 'bg-slate-100 text-slate-600',
  REJECTED: 'bg-rose-50 text-rose-600'
};

export const OtherServiceOrdersTab: React.FC = () => {
  const [orders, setOrders] = useState<OtherServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<OtherServiceOrder | null>(null);
  const [toast, setToast] = useState('');

  // Modal edit states
  const [editStatus, setEditStatus] = useState<string>('received');
  const [editPaymentStatus, setEditPaymentStatus] = useState<string>('PENDING_VERIFICATION');
  const [editNote, setEditNote] = useState('');
  const [editRejectionReason, setEditRejectionReason] = useState('');
  const [finalProofFile, setFinalProofFile] = useState<File | null>(null);
  const [updating, setUpdating] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/other-services/orders/admin');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setOrders(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch other service orders:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openOrderModal = (order: OtherServiceOrder) => {
    setSelected(order);
    setEditStatus(order.status || 'received');
    setEditPaymentStatus(order.paymentDetails?.paymentStatus || 'PENDING_VERIFICATION');
    setEditNote(order.adminNote || '');
    setEditRejectionReason(order.rejectionReason || '');
    setFinalProofFile(null);
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setUpdating(true);
    try {
      const fd = new FormData();
      fd.append('status', editStatus);
      fd.append('paymentStatus', editPaymentStatus);
      fd.append('adminNote', editNote);
      fd.append('rejectionReason', editRejectionReason);
      if (finalProofFile) {
        fd.append('finalProof', finalProofFile);
      }

      const res = await api.put(`/other-services/orders/${selected._id}`, fd);
      if (res.data?.success && res.data.data) {
        setOrders((prev) =>
          prev.map((o) => (o._id === selected._id ? res.data.data : o))
        );
        setSelected(null);
        showToast('Order updated successfully!');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update order.');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteOrder = async (order: OtherServiceOrder) => {
    if (!window.confirm(`Delete order ${order.trackingId} permanently?`)) return;
    try {
      await api.delete(`/other-services/orders/${order._id}`);
      setOrders((prev) => prev.filter((o) => o._id !== order._id));
      if (selected?._id === order._id) setSelected(null);
      showToast('Order deleted.');
    } catch {
      alert('Failed to delete order.');
    }
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.trackingId?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.mobile?.includes(q) ||
      o.serviceTitle?.toLowerCase().includes(q) ||
      o.printTitle?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Search & Status Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ORD ID, customer, mobile, service..."
            className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 placeholder:text-slate-400 text-sm font-bold outline-none focus:border-blue-400 shadow-sm"
          />
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Statuses</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchOrders}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Loading Other Service Orders...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-500">
              No Design / Print / Custom orders found yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Service &amp; Qty</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-black text-blue-700 block">
                        {order.trackingId}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-black text-slate-900">{order.serviceTitle}</p>
                      <p className="text-[11px] text-slate-500">
                        {order.categoryTag} • Qty: {order.quantity}
                        {order.printTitle ? ` • "${order.printTitle}"` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-800">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">{order.mobile}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-black text-slate-900">₹{order.amount}/-</p>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          PAYMENT_STATUS_STYLES[order.paymentDetails?.paymentStatus || 'PAYMENT_PENDING'] ||
                          'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {order.paymentDetails?.paymentStatus || 'PENDING'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-black border ${
                          ORDER_STATUS_STYLES[order.status] || ORDER_STATUS_STYLES.received
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openOrderModal(order)}
                          className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                          title="Inspect & Update Order"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order)}
                          className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          title="Delete Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect & Update Order Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Custom Order Details
                </p>
                <h3 className="text-lg font-black text-slate-900 font-mono">
                  {selected.trackingId} &mdash; {selected.serviceTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {/* Customer & Print Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase text-slate-400">Customer</p>
                  <p className="font-black text-slate-900 text-sm">{selected.customerName}</p>
                  <p className="font-bold text-slate-600">Mobile: {selected.mobile}</p>
                  {selected.email && <p className="text-slate-500">{selected.email}</p>}
                  <p className="text-slate-600 pt-1">
                    Mode:{' '}
                    <strong>
                      {selected.deliveryType === 'home_delivery' ? 'Home Delivery' : 'Shop Pickup'}
                    </strong>
                  </p>
                  {selected.address && <p className="text-slate-500">Address: {selected.address}</p>}
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase text-slate-400">Order Specs</p>
                  <p className="font-black text-slate-900 text-sm">
                    Qty: {selected.quantity} • ₹{selected.amount}/-
                  </p>
                  {selected.printTitle && (
                    <p className="text-slate-700">
                      Print Title: <strong>{selected.printTitle}</strong>
                    </p>
                  )}
                  {selected.selectedOptions &&
                    Object.entries(selected.selectedOptions).map(([k, v]) => (
                      <p key={k} className="text-slate-600">
                        {k}: <strong>{v}</strong>
                      </p>
                    ))}
                  <p className="text-slate-500 pt-1">
                    UTR / Payment: <strong>{selected.paymentDetails?.utrNumber || selected.paymentDetails?.method}</strong>
                  </p>
                </div>
              </div>

              {selected.instructions && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70">
                  <p className="text-[10px] font-black uppercase text-amber-700 mb-1">
                    Customer Instructions
                  </p>
                  <p className="text-slate-700 font-medium">{selected.instructions}</p>
                </div>
              )}

              {/* Uploaded Customer Files */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                  Customer Uploaded Files ({selected.uploadedFiles?.length || 0})
                </p>
                {selected.uploadedFiles && selected.uploadedFiles.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selected.uploadedFiles.map((file, idx) => (
                      <a
                        key={idx}
                        href={getMediaUrl(file.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span className="max-w-[180px] truncate">{file.name}</span>
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No files uploaded with this order.</p>
                )}
              </div>

              {/* Status Update Form */}
              <form onSubmit={handleUpdateOrder} className="space-y-4 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                      Order Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800"
                    >
                      {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                      Payment Verification Status
                    </label>
                    <select
                      value={editPaymentStatus}
                      onChange={(e) => setEditPaymentStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800"
                    >
                      <option value="PENDING_VERIFICATION">Pending Verification</option>
                      <option value="PAYMENT_PENDING">Payment Pending (Counter)</option>
                      <option value="PAID">Paid / Verified</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                    Admin Note / Progress Remark
                  </label>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Internal or customer status note..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800"
                  />
                </div>

                {editStatus === 'rejected' && (
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-rose-500 block mb-1">
                      Rejection Reason (shown on tracking page)
                    </label>
                    <input
                      type="text"
                      value={editRejectionReason}
                      onChange={(e) => setEditRejectionReason(e.target.value)}
                      placeholder="Explain reason for rejection..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 font-bold text-rose-800"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                    Upload Final Design Proof / Ready File (Optional)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-black cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>
                      {finalProofFile
                        ? finalProofFile.name
                        : selected.finalProofUrl
                        ? 'Replace Final Proof / Output File'
                        : 'Upload Ready Design / Certificate PDF'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setFinalProofFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 font-black text-slate-600 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {updating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Order Update
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
