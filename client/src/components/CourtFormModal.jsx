import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { SPORT_OPTIONS } from '../utils/format';

const EMPTY_FORM = {
  name: '',
  sportType: 'football',
  district: 'Cầu Giấy',
  address: '',
  pricePerHour: 200000,
  openHour: 6,
  closeHour: 22,
  amenities: 'Đèn chiếu sáng, Bãi gửi xe, Nước uống',
  imageUrl: '',
  description: '',
  status: 'active',
};

export default function CourtFormModal({
  open,
  initialCourt,
  onClose,
  onSubmit,
  submitting,
  serverError,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (initialCourt) {
      setForm({
        name: initialCourt.name || '',
        sportType: initialCourt.sportType || 'football',
        district: initialCourt.district || '',
        address: initialCourt.address || '',
        pricePerHour: initialCourt.pricePerHour || 200000,
        openHour: initialCourt.openHour ?? 6,
        closeHour: initialCourt.closeHour ?? 22,
        amenities: Array.isArray(initialCourt.amenities) ? initialCourt.amenities.join(', ') : '',
        imageUrl: initialCourt.imageUrl || '',
        description: initialCourt.description || '',
        status: initialCourt.status || 'active',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setLocalError('');
  }, [initialCourt, open]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (Number(form.closeHour) <= Number(form.openHour)) {
      setLocalError('Giờ đóng cửa phải lớn hơn giờ mở cửa');
      return;
    }
    setLocalError('');
    onSubmit({
      ...form,
      pricePerHour: Number(form.pricePerHour),
      openHour: Number(form.openHour),
      closeHour: Number(form.closeHour),
      amenities: form.amenities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  const sportChoices = SPORT_OPTIONS.filter((s) => s.value !== 'all');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="court-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 id="court-modal-title" className="font-display font-bold text-lg text-slate-900">
            {initialCourt ? 'Chỉnh sửa thông tin sân' : 'Thêm sân thể thao mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {(localError || serverError) && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {localError || serverError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="court-name" className="block text-sm font-medium text-slate-700 mb-1">
                Tên sân *
              </label>
              <input
                id="court-name"
                name="name"
                required
                minLength={3}
                value={form.name}
                onChange={handleChange}
                placeholder="VD: Sân Bóng Cỏ Nhân Tạo Cầu Giấy 7v7"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="court-sport" className="block text-sm font-medium text-slate-700 mb-1">
                Môn thể thao *
              </label>
              <select
                id="court-sport"
                name="sportType"
                value={form.sportType}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {sportChoices.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="court-district" className="block text-sm font-medium text-slate-700 mb-1">
                Khu vực / Quận *
              </label>
              <input
                id="court-district"
                name="district"
                required
                value={form.district}
                onChange={handleChange}
                placeholder="VD: Cầu Giấy"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="court-address" className="block text-sm font-medium text-slate-700 mb-1">
                Địa chỉ chi tiết *
              </label>
              <input
                id="court-address"
                name="address"
                required
                value={form.address}
                onChange={handleChange}
                placeholder="Số nhà, đường, phường, quận..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="court-price" className="block text-sm font-medium text-slate-700 mb-1">
                Giá thuê / giờ (VNĐ) *
              </label>
              <input
                id="court-price"
                name="pricePerHour"
                type="number"
                required
                min={20000}
                step={10000}
                value={form.pricePerHour}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="court-open" className="block text-sm font-medium text-slate-700 mb-1">
                  Giờ mở cửa
                </label>
                <input
                  id="court-open"
                  name="openHour"
                  type="number"
                  min={0}
                  max={23}
                  required
                  value={form.openHour}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="court-close" className="block text-sm font-medium text-slate-700 mb-1">
                  Giờ đóng cửa
                </label>
                <input
                  id="court-close"
                  name="closeHour"
                  type="number"
                  min={1}
                  max={24}
                  required
                  value={form.closeHour}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="court-status" className="block text-sm font-medium text-slate-700 mb-1">
                Trạng thái
              </label>
              <select
                id="court-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="active">Đang hoạt động</option>
                <option value="maintenance">Đang bảo trì</option>
              </select>
            </div>

            <div>
              <label htmlFor="court-image" className="block text-sm font-medium text-slate-700 mb-1">
                URL ảnh sân (tùy chọn)
              </label>
              <input
                id="court-image"
                name="imageUrl"
                type="url"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="court-amenities" className="block text-sm font-medium text-slate-700 mb-1">
                Tiện ích (ngăn cách bằng dấu phẩy)
              </label>
              <input
                id="court-amenities"
                name="amenities"
                value={form.amenities}
                onChange={handleChange}
                placeholder="Đèn LED, Bãi gửi xe, Phòng thay đồ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="court-desc" className="block text-sm font-medium text-slate-700 mb-1">
                Mô tả sân
              </label>
              <textarea
                id="court-desc"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                placeholder="Chất lượng mặt sân, ánh sáng, bãi xe..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {initialCourt ? 'Lưu thay đổi' : 'Tạo sân mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
