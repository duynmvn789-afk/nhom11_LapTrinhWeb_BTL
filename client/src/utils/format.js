export const SPORT_LABELS = {
  football: 'Bóng đá',
  badminton: 'Cầu lông',
  pickleball: 'Pickleball',
  tennis: 'Tennis',
  basketball: 'Bóng rổ',
};

export const SPORT_OPTIONS = [
  { value: 'all', label: 'Tất cả môn' },
  { value: 'football', label: 'Bóng đá' },
  { value: 'badminton', label: 'Cầu lông' },
  { value: 'pickleball', label: 'Pickleball' },
  { value: 'tennis', label: 'Tennis' },
  { value: 'basketball', label: 'Bóng rổ' },
];

export const STATUS_META = {
  pending_payment: {
    label: 'Chờ thanh toán',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  awaiting_verification: {
    label: 'Chờ chủ sân duyệt',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  confirmed: {
    label: 'Đã xác nhận',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  completed: {
    label: 'Hoàn thành',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  cancelled: {
    label: 'Đã hủy',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  active: {
    label: 'Đang hoạt động',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  maintenance: {
    label: 'Đang bảo trì',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export function formatVND(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(amount) || 0)}đ`;
}

export function formatHourRange(startHour, endHour) {
  const pad = (h) => `${String(h).padStart(2, '0')}:00`;
  return `${pad(startHour)} - ${pad(endHour)}`;
}

export function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSlotInPast(dateStr, startHour) {
  const now = new Date();
  const today = getTodayStr();
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  return Number(startHour) <= now.getHours();
}

export function formatDateVN(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export function getSportLabel(sportType) {
  return SPORT_LABELS[sportType] || sportType;
}

export const FALLBACK_COURT_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><rect x="60" y="60" width="680" height="380" rx="16" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="4"/><line x1="400" y1="60" x2="400" y2="440" stroke="rgba(255,255,255,0.45)" stroke-width="4"/><circle cx="400" cy="250" r="65" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="4"/><text x="400" y="478" text-anchor="middle" fill="#ECFDF5" font-family="sans-serif" font-size="22" font-weight="600">SânNhanh</text></svg>'
  );
