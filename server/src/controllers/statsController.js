import Booking from '../models/Booking.js';
import Court from '../models/Court.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { addDaysStr } from '../utils/time.js';
import { expireStalePendingBookings } from './bookingController.js';

// TV4: Thống kê doanh thu & lượt đặt cho Chủ sân
export const getOwnerStats = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  const fromDate = addDaysStr(-(days - 1));

  const [bookings, totalCourts, activeCourts] = await Promise.all([
    Booking.find({
      ownerId: req.user._id,
      date: { $gte: fromDate },
    })
      .populate('userId', 'name phone')
      .sort({ date: 1, startHour: 1 }),
    Court.countDocuments({ ownerId: req.user._id }),
    Court.countDocuments({ ownerId: req.user._id, status: 'active' }),
  ]);

  let totalRevenue = 0;
  let pendingPaymentCount = 0;
  let confirmedCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;

  const dailyMap = new Map();
  const courtMap = new Map();

  for (const b of bookings) {
    if (b.status === 'pending_payment' || b.status === 'awaiting_verification') {
      pendingPaymentCount += 1;
    } else if (b.status === 'confirmed') {
      confirmedCount += 1;
    } else if (b.status === 'completed') {
      completedCount += 1;
    } else if (b.status === 'cancelled') {
      cancelledCount += 1;
    }

    // Chỉ tính doanh thu cho các đơn đã xác nhận thanh toán hoặc hoàn thành
    if (b.status === 'confirmed' || b.status === 'completed') {
      totalRevenue += b.totalPrice;

      const dayEntry = dailyMap.get(b.date) || { date: b.date, revenue: 0, bookings: 0 };
      dayEntry.revenue += b.totalPrice;
      dayEntry.bookings += 1;
      dailyMap.set(b.date, dayEntry);

      const courtEntry = courtMap.get(b.courtName) || {
        courtName: b.courtName,
        revenue: 0,
        bookings: 0,
      };
      courtEntry.revenue += b.totalPrice;
      courtEntry.bookings += 1;
      courtMap.set(b.courtName, courtEntry);
    }
  }

  const totalBookings = bookings.length;
  const cancellationRate =
    totalBookings > 0 ? Math.round((cancelledCount / totalBookings) * 1000) / 10 : 0;

  const dailyRevenue = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const revenueByCourt = Array.from(courtMap.values()).sort((a, b) => b.revenue - a.revenue);
  const recentBookings = [...bookings]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 12);

  res.status(200).json({
    rangeDays: days,
    fromDate,
    summary: {
      totalRevenue,
      totalBookings,
      pendingPaymentCount,
      confirmedCount,
      completedCount,
      cancelledCount,
      cancellationRate,
      totalCourts,
      activeCourts,
    },
    dailyRevenue,
    revenueByCourt,
    recentBookings,
  });
});
