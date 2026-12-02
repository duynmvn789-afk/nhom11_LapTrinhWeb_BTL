import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import {
  STATUS_META,
  formatDateVN,
  formatHourRange,
  formatVND,
} from '../utils/format';

function formatCountdown(ms) {
  if (ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function PaymentPage() {
  const { paymentCode } = useParams();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [acting, setActing] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [qrFailed, setQrFailed] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);

  const fetchPayment = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/bookings/payment/${paymentCode}`);
      setPayment(res.data.payment);
      setQrFailed(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được thông tin thanh toán'));
    } finally {
      setLoading(false);
    }
  }, [paymentCode]);

  useEffect(() => {
    setLoading(true);
    fetchPayment();
  }, [fetchPayment]);

  useEffect(() => {
    if (!payment?.expiresAt || payment.status !== 'pending_payment') {
      setRemainingMs(0);
      return undefined;
    }

    const updateTimer = () => {
      const diff = new Date(payment.expiresAt).getTime() - Date.now();
      setRemainingMs(Math.max(0, diff));
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [payment?.expiresAt, payment?.status]);

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Trình duyệt không cho phép clipboard
    }
  };

  const runAction = async (endpoint, actionKey) => {
    setError('');
    setNotice('');
    setActing(actionKey);
    try {
      const res = await api.patch(`/bookings/payment/${paymentCode}/${endpoint}`);
      setPayment(res.data.payment);
      setNotice(res.data.message || 'Cập nhật trạng thái thành công');
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xử lý yêu cầu thanh toán'));
    } finally {
      setActing('');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="h-10 w-64 rounded-xl bg-slate-200/70 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-96 rounded-3xl bg-slate-200/70 animate-pulse" />
          <div className="h-96 rounded-3xl bg-slate-200/70 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 max-w-lg mx-auto">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="font-display font-bold text-xl text-slate-900">
          {error || 'Không tìm thấy phiên thanh toán'}
        </h1>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Xem lịch sử đặt sân
        </Link>
      </div>
    );
  }

  const statusMeta = STATUS_META[payment.status] || STATUS_META.pending_payment;
  const isPending = payment.status === 'pending_payment';
  const isAwaiting = payment.status === 'awaiting_verification';
  const isPaid = payment.status === 'confirmed' || payment.status === 'completed';
  const isCancelled = payment.status === 'cancelled';

  const transferFields = [
    { key: 'bank', label: 'Ngân hàng', value: payment.bank.bankId },
    { key: 'accountNo', label: 'Số tài khoản', value: payment.bank.accountNo, mono: true },
    { key: 'accountName', label: 'Chủ tài khoản', value: payment.bank.accountName },
    { key: 'amount', label: 'Số tiền cần chuyển', value: formatVND(payment.totalAmount), raw: String(payment.totalAmount), highlight: true },
    { key: 'content', label: 'Nội dung chuyển khoản', value: payment.paymentContent, mono: true, highlight: true },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Về lịch sử đặt sân
          </Link>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 flex flex-wrap items-center gap-3">
            <span>Thanh toán chuyển khoản VietQR</span>
            <span
              className={`px-3 py-1 rounded-xl border text-xs font-semibold ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Mã phiên thanh toán: <strong className="text-slate-900">{payment.paymentCode}</strong>
          </p>
        </div>

        {isPending && payment.expiresAt && (
          <div className="px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-xs font-medium text-amber-700">Thời gian giữ khung giờ</p>
              <p className="font-display font-extrabold text-lg tabular-nums leading-none mt-0.5">
                {formatCountdown(remainingMs)}
              </p>
            </div>
          </div>
        )}
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isPaid && (
        <div className="p-6 rounded-3xl bg-emerald-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-100 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display font-bold text-xl">Thanh toán đã được xác nhận!</h2>
              <p className="text-emerald-50 text-sm mt-1">
                Khung giờ sân của bạn đã được giữ chính thức. Chúc bạn có buổi chơi thật vui!
              </p>
            </div>
          </div>
          <Link
            to="/bookings"
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-white text-emerald-700 text-sm font-bold hover:bg-emerald-50 shrink-0"
          >
            Xem đơn của tôi
          </Link>
        </div>
      )}

      {isAwaiting && (
        <div className="p-5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display font-bold text-base">
              Đã ghi nhận chuyển khoản — Đang chờ Chủ sân đối soát
            </p>
            <p className="text-sm text-indigo-800">
              Khung giờ của bạn vẫn đang được giữ an toàn. Chủ sân sẽ bấm duyệt xác nhận trong mục Thống kê & Lịch đặt.
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(acting)}
            onClick={() => runAction('confirm-demo', 'demo')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 shrink-0"
          >
            {acting === 'demo' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Xác nhận ngay (Demo)
          </button>
        </div>
      )}

      {isCancelled && (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display font-bold text-base">Phiên thanh toán đã bị hủy hoặc hết hạn</p>
            <p className="text-sm mt-0.5">
              Các khung giờ đã được giải phóng. Bạn có thể chọn lại khung giờ trống mới.
            </p>
          </div>
          <Link
            to="/courts"
            className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 shrink-0"
          >
            Đặt sân khác
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cột trái: Mã VietQR */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 flex flex-col items-center text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
            <QrCode className="w-4 h-4" />
            <span>Quét bằng ứng dụng ngân hàng (VietQR)</span>
          </div>

          <div className="w-full max-w-[300px] rounded-2xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
            {!qrFailed ? (
              <img
                src={payment.qrUrl}
                alt={`Mã VietQR thanh toán ${formatVND(payment.totalAmount)} cho ${payment.bank.accountName}`}
                onError={() => setQrFailed(true)}
                className="w-full h-auto rounded-xl"
              />
            ) : (
              <div className="py-10 px-4 text-center space-y-2">
                <QrCode className="w-12 h-12 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">
                  Không tải được ảnh QR từ VietQR
                </p>
                <p className="text-xs text-slate-500">
                  Kiểm tra kết nối Internet hoặc sao chép thông tin chuyển khoản bên cạnh để chuyển thủ công.
                </p>
              </div>
            )}
          </div>

          <div className="text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">
              Mã QR đã điền sẵn số tiền & nội dung chuyển khoản
            </p>
            <p>
              Hỗ trợ hầu hết ứng dụng ngân hàng Việt Nam (BIDV SmartBanking, VCB Digibank, MB Bank, Techcombank, Momo...).
            </p>
          </div>
        </section>

        {/* Cột phải: Chi tiết chuyển khoản + Danh sách khung giờ + Nút xác nhận */}
        <div className="lg:col-span-7 space-y-5">
          <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              Thông tin chuyển khoản
            </h2>

            <div className="divide-y divide-slate-100">
              {transferFields.map((field) => (
                <div
                  key={field.key}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{field.label}</p>
                    <p
                      className={`mt-0.5 break-all ${
                        field.highlight
                          ? 'font-display font-bold text-base text-emerald-700'
                          : 'font-semibold text-sm text-slate-900'
                      } ${field.mono ? 'font-mono tabular-nums' : 'tabular-nums'}`}
                    >
                      {field.value}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(field.key, field.raw || field.value)}
                    aria-label={`Sao chép ${field.label}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 shrink-0 transition-colors"
                  >
                    {copiedKey === field.key ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Đã chép
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Chép
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>

            {isPending && (
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(acting)}
                    onClick={() => runAction('mark-paid', 'mark-paid')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors disabled:opacity-60"
                  >
                    {acting === 'mark-paid' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    Tôi đã chuyển khoản
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(acting)}
                    onClick={() => runAction('confirm-demo', 'demo')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-60"
                  >
                    {acting === 'demo' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Xác nhận ngay (Demo)
                  </button>
                </div>

                <button
                  type="button"
                  disabled={Boolean(acting)}
                  onClick={() => {
                    if (window.confirm('Hủy đơn chờ thanh toán và giải phóng các khung giờ này?')) {
                      runAction('cancel', 'cancel');
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold hover:bg-rose-50 disabled:opacity-60"
                >
                  {acting === 'cancel' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  Hủy đơn & giải phóng khung giờ
                </button>
              </div>
            )}
          </section>

          <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              Chi tiết khung giờ đặt ({payment.bookings.length})
            </h2>

            <div className="divide-y divide-slate-100">
              {payment.bookings.map((b) => (
                <div key={b._id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold text-sm text-slate-900">{b.courtName}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                        {formatDateVN(b.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        {formatHourRange(b.startHour, b.endHour)}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-sm text-emerald-700 tabular-nums shrink-0">
                    {formatVND(b.totalPrice)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
