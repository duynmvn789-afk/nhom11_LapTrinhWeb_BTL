import crypto from 'node:crypto';

export function getPaymentBankConfig() {
  return {
    bankId: process.env.PAYMENT_BANK_ID || 'BIDV',
    accountNo: process.env.PAYMENT_ACCOUNT_NO || '4860801329',
    accountName: process.env.PAYMENT_ACCOUNT_NAME || 'LE DUC DUY',
    template: process.env.PAYMENT_QR_TEMPLATE || 'compact2',
    holdMinutes: Math.max(1, Number(process.env.PAYMENT_HOLD_MINUTES) || 15),
  };
}

export function generatePaymentCode() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SN${Date.now().toString().slice(-6)}${rand}`;
}

export function slugifyCourtName(name) {
  const ascii = String(name || 'san')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (ascii || 'san').slice(0, 24).replace(/_+$/, '');
}

export function formatDateCompact(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d}/${m}/${y}`;
}

export function buildTransferContent(bookings) {
  const list = Array.isArray(bookings) ? bookings : [bookings];
  const first = list[0];
  if (!first) return 'datsan';

  const courtSlug = slugifyCourtName(first.courtName);
  const startLabel = `${String(first.startHour).padStart(2, '0')}:00`;
  const timeLabel =
    list.length === 1
      ? startLabel
      : `${startLabel}_${list.length}khung`;
  const dateLabel = formatDateCompact(first.date);

  return `${courtSlug}_${timeLabel}_${dateLabel}`;
}

export function buildVietQrUrl({ amount, addInfo }) {
  const { bankId, accountNo, accountName, template } = getPaymentBankConfig();
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
  const params = new URLSearchParams({
    amount: String(safeAmount),
    addInfo: String(addInfo || ''),
    accountName,
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-${encodeURIComponent(template)}.png?${params.toString()}`;
}
