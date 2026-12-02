import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Pencil,
  QrCode,
  X,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import {
  STATUS_META,
  formatDateVN,
  formatHourRange,
  formatVND,
  getTodayStr,
  isSlotInPast,
} from '../utils/format';

const STATUS_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending_payment', label: 'Chờ thanh toán' },
  { value: 'awaiting_verification', label: 'Chờ duyệt' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
];

export default function BookingHistoryPage() {
  const location = useLocation();
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ date: '', startHour: 18, endHour: 19, note: '' });
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings/my', {
        params: { status: statusFilter, page, limit: 8 },
      });
      setBookings(res.data.data || []);
      setPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được lịch sử đặt sân'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (booking) => {
    if (
      !window.confirm(
        `Hủy đơn đặt "${booking.courtName}" ngày ${formatDateVN(booking.date)} (${formatHourRange(
          booking.startHour,
          booking.endHour
        )})?`
      )
    ) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await api.patch(`/bookings/${booking._id}/cancel`);
      setNotice('Đã hủy sân và giải phóng khung giờ.');
      fetchBookings();
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể hủy đơn đặt sân'));
    }
  };

  const openEditModal = (b) => {
    setEditing(b);
    setEditForm({
      date: b.date,
      startHour: b.startHour,
      endHour: b.endHour,
      note: b.note || '',
    });
    setEditError('');
    setError('');
    setNotice('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError('');
    try {
      await api.put(`/bookings/${editing._id}`, {
        date: editForm.date,
        startHour: Number(editForm.startHour),
        endHour: Number(editForm.endHour),
        note: editForm.note,
      });
      setEditing(null);
      setNotice('Đã cập nhật lịch đặt sân thành công.');
      fetchBookings();
    } catch (err) {
      setEditError(getErrorMessage(err, 'Không thể cập nhật đơn đặt sân'));
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
            Lịch sử đặt sân của tôi
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Tổng cộng {pagination.total} đơn đặt sân
          </p>
        </div>
        <Link
          to="/courts"
          className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 self-start sm:self-auto"
        >
          Đặt thêm sân mới
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
            className={`px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold transition-colors ${
              statusFilter === tab.value
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg text-slate-900">
            Chưa có đơn đặt sân nào
          </p>
          <p className="text-sm text-slate-600">
            Khám phá danh sách sân thể thao và chọn khung giờ phù hợp với lịch của bạn.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const meta = STATUS_META[b.status] || STATUS_META.confirmed;
            const notPast = !isSlotInPast(b.date, b.startHour);
            const needsPayment =
              (b.status === 'pending_payment' || b.status === 'awaiting_verification') &&
              Boolean(b.paymentCode);
            const canEdit =
              (b.status === 'pending_payment' || b.status === 'confirmed') && notPast;
            const canCancel =
              ['pending_payment', 'awaiting_verification', 'confirmed'].includes(b.status) &&
              notPast;

            return (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-xs font-semibold ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                    {b.courtId?._id ? (
                      <Link
                        to={`/courts/${b.courtId._id}`}
                        className="font-display font-bold text-base sm:text-lg text-slate-900 hover:text-emerald-700"
                      >
                        {b.courtName}
                      </Link>
                    ) : (
                      <span className="font-display font-bold text-base sm:text-lg text-slate-900">
                        {b.courtName}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      {formatDateVN(b.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      {formatHourRange(b.startHour, b.endHour)}
                    </span>
                    <span className="font-bold text-emerald-700">
                      {formatVND(b.totalPrice)}
                    </span>
                  </div>

                  {b.paymentContent && (
                    <p className="text-xs text-slate-500 font-mono">
                      Nội dung CK: {b.paymentContent}
                    </p>
                  )}
                  {b.note && (
                    <p className="text-xs text-slate-500">Ghi chú: {b.note}</p>
                  )}
                </div>

                {(needsPayment || canEdit || canCancel) && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {needsPayment && (
                      <Link
                        to={`/payment/${b.paymentCode}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600"
                      >
                        <QrCode className="w-4 h-4" />
                        {b.status === 'pending_payment' ? 'Thanh toán QR' : 'Xem mã QR'}
                      </Link>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="w-4 h-4" />
                        Đổi giờ / Sửa
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="w-4 h-4" />
                        Hủy sân
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-medium disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                Trước
              </button>
              <span className="px-3 text-sm font-semibold tabular-nums">
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-medium disabled:opacity-40"
              >
                Sau
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-slate-900">
                Đổi lịch / Sửa ghi chú
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Đóng"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <p className="text-sm font-semibold text-emerald-700">{editing.courtName}</p>
              {editError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                  {editError}
                </div>
              )}

              <div>
                <label htmlFor="edit-date" className="block text-sm font-medium text-slate-700 mb-1">
                  Ngày đặt
                </label>
                <input
                  id="edit-date"
                  type="date"
                  min={getTodayStr()}
                  required
                  value={editForm.date}
                  onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-start" className="block text-sm font-medium text-slate-700 mb-1">
                    Giờ bắt đầu
                  </label>
                  <input
                    id="edit-start"
                    type="number"
                    min={editing.courtId?.openHour ?? 6}
                    max={(editing.courtId?.closeHour ?? 22) - 1}
                    required
                    value={editForm.startHour}
                    onChange={(e) =>
                      setEditForm((f) => ({
                        ...f,
                        startHour: Number(e.target.value),
                        endHour: Math.max(Number(e.target.value) + 1, f.endHour),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="edit-end" className="block text-sm font-medium text-slate-700 mb-1">
                    Giờ kết thúc
                  </label>
                  <input
                    id="edit-end"
                    type="number"
                    min={editForm.startHour + 1}
                    max={editing.courtId?.closeHour ?? 22}
                    required
                    value={editForm.endHour}
                    onChange={(e) => setEditForm((f) => ({ ...f, endHour: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-note" className="block text-sm font-medium text-slate-700 mb-1">
                  Ghi chú
                </label>
                <textarea
                  id="edit-note"
                  rows={2}
                  maxLength={300}
                  value={editForm.note}
                  onChange={(e) => setEditForm((f) => ({ ...f, note: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
