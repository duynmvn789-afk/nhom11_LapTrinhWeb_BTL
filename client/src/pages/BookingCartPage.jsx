import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import {
  clearCart,
  removeSlot,
  selectCartItems,
  selectCartTotal,
  updateSlotNote,
} from '../store/bookingCartSlice';
import {
  formatDateVN,
  formatHourRange,
  formatVND,
  getSportLabel,
} from '../utils/format';

export default function BookingCartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector(selectCartItems);
  const total = useSelector(selectCartTotal);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        items: items.map((item) => ({
          courtId: item.courtId,
          date: item.date,
          startHour: item.startHour,
          endHour: item.endHour,
          note: item.note || '',
        })),
      });
      dispatch(clearCart());
      const paymentCode = res.data?.payment?.paymentCode;
      if (paymentCode) {
        navigate(`/payment/${paymentCode}`);
      } else {
        navigate('/bookings', {
          state: { notice: `Đặt thành công ${items.length} khung giờ sân!` },
        });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xác nhận đặt sân, vui lòng kiểm tra lại khung giờ'));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 max-w-xl mx-auto">
        <span className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7" />
        </span>
        <h1 className="font-display font-bold text-2xl text-slate-900">
          Giỏ đặt sân đang trống
        </h1>
        <p className="text-sm text-slate-600">
          Hãy chọn sân và các khung giờ còn trống để thêm vào giỏ trước khi xác nhận.
        </p>
        <Link
          to="/courts"
          className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          Khám phá sân ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
            Giỏ đặt sân ({items.length} khung giờ)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kiểm tra lại khung giờ và thêm ghi chú cho chủ sân trước khi xác nhận.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(clearCart())}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-rose-200 text-rose-700 bg-rose-50/50 text-sm font-medium hover:bg-rose-50"
        >
          <Trash2 className="w-4 h-4" />
          Xóa toàn bộ giỏ
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <Link
                    to={`/courts/${item.courtId}`}
                    className="font-display font-bold text-base sm:text-lg text-slate-900 hover:text-emerald-700"
                  >
                    {item.courtName}
                  </Link>
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-600">
                    {item.sportType && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-medium">
                        {getSportLabel(item.sportType)}
                      </span>
                    )}
                    {item.district && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {item.district}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 tabular-nums font-medium text-slate-800">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      {formatDateVN(item.date)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums font-medium text-slate-800">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      {formatHourRange(item.startHour, item.endHour)}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-display font-bold text-base text-emerald-700 tabular-nums">
                    {formatVND(item.price)}
                  </p>
                  <button
                    type="button"
                    onClick={() => dispatch(removeSlot(item.key))}
                    aria-label="Xóa khung giờ khỏi giỏ"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={`note-${item.key}`} className="sr-only">
                  Ghi chú cho khung giờ này
                </label>
                <input
                  id={`note-${item.key}`}
                  type="text"
                  maxLength={300}
                  value={item.note || ''}
                  onChange={(e) =>
                    dispatch(updateSlotNote({ key: item.key, note: e.target.value }))
                  }
                  placeholder="Ghi chú thêm (VD: thuê thêm bóng, áo bib, vợt)..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          ))}
        </div>

        <aside>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Tóm tắt đơn đặt sân
            </h2>

            <div className="space-y-2.5 text-sm border-y border-slate-100 py-4">
              <div className="flex items-center justify-between text-slate-600">
                <span>Số khung giờ</span>
                <span className="font-semibold text-slate-900 tabular-nums">{items.length} giờ</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Phí đặt chỗ online</span>
                <span className="font-semibold text-emerald-700">Miễn phí</span>
              </div>
              <div className="flex items-center justify-between pt-2 text-base font-bold text-slate-900">
                <span>Tổng cộng</span>
                <span className="font-display text-xl text-emerald-700 tabular-nums">
                  {formatVND(total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {submitting ? 'Đang giữ sân & tạo mã QR...' : 'Đặt sân & Thanh toán VietQR'}
            </button>

            <p className="text-xs text-slate-500 leading-relaxed">
              Sau khi kiểm tra không trùng giờ, hệ thống sẽ giữ chỗ 15 phút và mở mã VietQR (đã điền sẵn số tiền & nội dung) để bạn thanh toán trước.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
