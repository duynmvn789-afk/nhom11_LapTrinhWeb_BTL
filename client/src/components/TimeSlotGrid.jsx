import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Calendar, Check, Clock, Lock, ShoppingBag, Wrench } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { selectCartItems, toggleSlot } from '../store/bookingCartSlice';
import { formatVND, getTodayStr } from '../utils/format';

export default function TimeSlotGrid({ court, isOwnCourt }) {
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);
  const [date, setDate] = useState(getTodayStr());
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get('/bookings/availability', { params: { courtId: court._id, date } })
      .then((res) => {
        if (active) setSlots(res.data.slots || []);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Không tải được lịch trống'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [court._id, date]);

  const selectedKeys = new Set(cartItems.map((i) => i.key));
  const selectedForThisCourt = cartItems.filter((i) => i.courtId === court._id);

  const handleSlotClick = (slot) => {
    const key = `${court._id}_${date}_${slot.startHour}`;
    const alreadySelected = selectedKeys.has(key);
    // Luôn cho phép bỏ chọn một khung giờ cũ đang nằm trong giỏ, nhưng chỉ cho thêm mới khi sân khả dụng và không phải sân của mình
    if (!alreadySelected && (slot.status !== 'available' || isOwnCourt)) return;
    dispatch(
      toggleSlot({
        courtId: court._id,
        courtName: court.name,
        district: court.district,
        sportType: court.sportType,
        date,
        startHour: slot.startHour,
        endHour: slot.endHour,
        price: slot.price,
      })
    );
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            Lịch trống theo khung giờ
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Chọn ngày và nhấn vào khung giờ trống để thêm vào giỏ đặt sân.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="booking-date" className="text-sm font-medium text-slate-700 shrink-0">
            Ngày chơi:
          </label>
          <input
            id="booking-date"
            type="date"
            min={getTodayStr()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-300 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {isOwnCourt && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          Đây là sân do bạn quản lý. Bạn chỉ có thể xem trạng thái lịch trống, không thể tự đặt sân của chính mình.
        </div>
      )}

      {court.status !== 'active' && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-center gap-2">
          <Wrench className="w-4 h-4 shrink-0" />
          <span>Sân hiện đang tạm ngưng bảo trì nên chưa mở đặt lịch.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-white" />
          Còn trống
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-600" />
          Đã chọn trong giỏ
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-slate-200" />
          Đã có người đặt
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-dashed border-slate-300" />
          Đã qua giờ
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-[68px] rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {slots.map((slot) => {
            const key = `${court._id}_${date}_${slot.startHour}`;
            const isSelected = !isOwnCourt && selectedKeys.has(key);
            const isUnavailable = slot.status !== 'available';
            const disabled = isOwnCourt || (isUnavailable && !isSelected);

            let styles =
              'bg-white border-slate-200 text-slate-900 hover:border-emerald-500 hover:bg-emerald-50/50';
            let statusText = formatVND(slot.price);
            let icon = <Clock className="w-3.5 h-3.5 text-emerald-600" />;

            if (slot.status === 'booked') {
              styles = isSelected
                ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
                : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed';
              statusText = isSelected ? 'Đã đặt (Bấm để bỏ)' : 'Đã đặt';
              icon = <Lock className="w-3.5 h-3.5 text-slate-400" />;
            } else if (slot.status === 'past') {
              styles = isSelected
                ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
                : 'bg-slate-50 border-dashed border-slate-200 text-slate-500 cursor-not-allowed';
              statusText = isSelected ? 'Hết giờ (Bấm để bỏ)' : 'Hết giờ';
              icon = <Clock className="w-3.5 h-3.5 text-slate-400" />;
            } else if (slot.status === 'maintenance') {
              styles = isSelected
                ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                : 'bg-amber-50/60 border-amber-200 text-amber-700 cursor-not-allowed';
              statusText = isSelected ? 'Bảo trì (Bấm để bỏ)' : 'Bảo trì';
              icon = <Wrench className="w-3.5 h-3.5 text-amber-500" />;
            } else if (isSelected) {
              styles = 'bg-emerald-600 border-emerald-600 text-white shadow-xs';
              statusText = 'Trong giỏ';
              icon = <Check className="w-3.5 h-3.5 text-white" />;
            }

            return (
              <button
                key={slot.startHour}
                type="button"
                disabled={disabled}
                onClick={() => handleSlotClick(slot)}
                className={`min-h-[68px] p-3 rounded-xl border text-left transition-colors duration-200 flex flex-col justify-between ${styles}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-sm tabular-nums">{slot.label}</span>
                  {icon}
                </div>
                <span
                  className={`text-xs font-medium tabular-nums ${
                    isSelected ? 'text-emerald-50' : 'opacity-80'
                  }`}
                >
                  {statusText}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selectedForThisCourt.length > 0 && !isOwnCourt && (
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50/70 -mx-5 sm:-mx-6 -mb-5 sm:-mb-6 px-5 sm:px-6 py-4 rounded-b-2xl">
          <div className="text-sm text-slate-800">
            Đã chọn{' '}
            <strong className="text-emerald-700 tabular-nums">
              {selectedForThisCourt.length} khung giờ
            </strong>{' '}
            cho sân này · Tạm tính{' '}
            <strong className="text-emerald-700 tabular-nums">
              {formatVND(selectedForThisCourt.reduce((s, i) => s + i.price, 0))}
            </strong>
          </div>
          <Link
            to="/cart"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            Đi tới giỏ đặt sân
          </Link>
        </div>
      )}
    </section>
  );
}
