import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Banknote,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Percent,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import {
  STATUS_META,
  formatDateVN,
  formatHourRange,
  formatVND,
} from '../utils/format';

export default function OwnerStatsPage() {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/stats/owner', { params: { days } });
      setStats(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được dữ liệu thống kê'));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleBookingAction = async (bookingId, action) => {
    setError('');
    setNotice('');
    try {
      await api.patch(`/bookings/${bookingId}/${action}`);
      const msgMap = {
        'confirm-payment': 'Đã xác nhận nhận tiền chuyển khoản cho đơn đặt sân.',
        complete: 'Đã đánh dấu hoàn thành đơn đặt sân.',
        cancel: 'Đã hủy đơn và giải phóng khung giờ.',
      };
      setNotice(msgMap[action] || 'Đã cập nhật trạng thái đơn.');
      fetchStats();
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể cập nhật trạng thái đơn'));
    }
  };

  const summary = stats?.summary || {
    totalRevenue: 0,
    totalBookings: 0,
    pendingPaymentCount: 0,
    confirmedCount: 0,
    completedCount: 0,
    cancelledCount: 0,
    cancellationRate: 0,
    totalCourts: 0,
    activeCourts: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
            Thống kê doanh thu & Lịch đặt
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tổng hợp doanh thu các đơn đã xác nhận & hoàn thành (gồm cả lịch đặt sắp tới).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-sm font-semibold transition-colors ${
                days === d
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {d} ngày
            </button>
          ))}
        </div>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Tổng doanh thu',
                value: formatVND(summary.totalRevenue),
                sub: `${summary.confirmedCount} đã xác nhận · ${summary.completedCount} hoàn thành`,
                icon: Banknote,
                accent: 'bg-emerald-50 text-emerald-700',
              },
              {
                label: 'Tổng lượt đặt',
                value: String(summary.totalBookings),
                sub:
                  summary.pendingPaymentCount > 0
                    ? `${summary.pendingPaymentCount} đơn chờ thanh toán / duyệt`
                    : `Từ ${formatDateVN(stats?.fromDate)} trở đi`,
                icon: CalendarCheck,
                accent: 'bg-sky-50 text-sky-700',
              },
              {
                label: 'Sân đang hoạt động',
                value: `${summary.activeCourts}/${summary.totalCourts}`,
                sub: 'Cụm sân thuộc quản lý',
                icon: Building2,
                accent: 'bg-indigo-50 text-indigo-700',
              },
              {
                label: 'Tỉ lệ hủy đơn',
                value: `${summary.cancellationRate}%`,
                sub: `${summary.cancelledCount} đơn đã hủy`,
                icon: Percent,
                accent: 'bg-amber-50 text-amber-700',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {card.label}
                    </p>
                    <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums">
                      {card.value}
                    </p>
                    <p className="text-xs text-slate-500">{card.sub}</p>
                  </div>
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h2 className="font-display font-bold text-base text-slate-900">
                Xu hướng doanh thu theo ngày chơi
              </h2>
              {stats?.dailyRevenue?.length ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.dailyRevenue}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(d) => d.slice(5)}
                        tick={{ fontSize: 12, fill: '#475569' }}
                      />
                      <YAxis
                        tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                        tick={{ fontSize: 12, fill: '#475569' }}
                      />
                      <Tooltip
                        formatter={(val) => [formatVND(val), 'Doanh thu']}
                        labelFormatter={(label) => `Ngày ${formatDateVN(label)}`}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#059669"
                        fill="#10B981"
                        fillOpacity={0.2}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-12 text-center">
                  Chưa có dữ liệu doanh thu trong khoảng thời gian này.
                </p>
              )}
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h2 className="font-display font-bold text-base text-slate-900">
                Doanh thu theo từng sân
              </h2>
              {stats?.revenueByCourt?.length ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.revenueByCourt.slice(0, 6)}
                      layout="vertical"
                      margin={{ left: 10, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        type="number"
                        tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                        tick={{ fontSize: 12, fill: '#475569' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="courtName"
                        width={130}
                        tick={{ fontSize: 11, fill: '#334155' }}
                        tickFormatter={(name) =>
                          name.length > 18 ? `${name.slice(0, 18)}…` : name
                        }
                      />
                      <Tooltip formatter={(val) => [formatVND(val), 'Doanh thu']} />
                      <Bar dataKey="revenue" fill="#F97316" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-12 text-center">
                  Chưa có dữ liệu theo sân.
                </p>
              )}
            </section>
          </div>

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200">
              <h2 className="font-display font-bold text-base text-slate-900">
                Đơn đặt sân gần đây
              </h2>
            </div>

            {stats?.recentBookings?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-5">Sân</th>
                      <th className="py-3 px-4">Khách hàng</th>
                      <th className="py-3 px-4">Ngày & Giờ</th>
                      <th className="py-3 px-4">Tổng tiền</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-5 text-right">Xử lý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {stats.recentBookings.map((b) => {
                      const meta = STATUS_META[b.status] || STATUS_META.confirmed;
                      return (
                        <tr key={b._id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5">
                            <div className="font-semibold text-slate-900">{b.courtName}</div>
                            {b.paymentContent && (
                              <div className="text-xs text-slate-500 font-mono mt-0.5">
                                {b.paymentContent}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <div>{b.userId?.name || b.customerName}</div>
                            {b.userId?.phone && (
                              <div className="text-xs text-slate-500 tabular-nums">
                                {b.userId.phone}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tabular-nums text-slate-700">
                            {formatDateVN(b.date)} · {formatHourRange(b.startHour, b.endHour)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-emerald-700 tabular-nums">
                            {formatVND(b.totalPrice)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-lg border text-xs font-semibold ${meta.className}`}
                            >
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 whitespace-nowrap text-right">
                            {b.status === 'pending_payment' || b.status === 'awaiting_verification' ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleBookingAction(b._id, 'confirm-payment')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Duyệt thu tiền
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBookingAction(b._id, 'cancel')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Hủy
                                </button>
                              </div>
                            ) : b.status === 'confirmed' ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleBookingAction(b._id, 'complete')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Hoàn thành
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBookingAction(b._id, 'cancel')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-8 text-center">
                Chưa có đơn đặt sân nào trong khoảng thời gian này.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
