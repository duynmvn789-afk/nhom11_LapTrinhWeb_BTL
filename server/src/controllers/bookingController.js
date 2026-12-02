import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  buildHoursArray,
  formatHourRange,
  getTodayDateStr,
  isSlotInPast,
  isValidDateStr,
} from '../utils/time.js';
import {
  buildTransferContent,
  buildVietQrUrl,
  generatePaymentCode,
  getPaymentBankConfig,
} from '../utils/payment.js';

const ACTIVE_PENDING_STATUSES = ['pending_payment', 'awaiting_verification'];
const CANCELLABLE_STATUSES = ['pending_payment', 'awaiting_verification', 'confirmed'];

// Tự động giải phóng các khung giờ đã hết thời gian giữ chỗ mà chưa thanh toán
export async function expireStalePendingBookings() {
  await Booking.updateMany(
    {
      status: 'pending_payment',
      isActive: true,
      paymentExpiresAt: { $ne: null, $lte: new Date() },
    },
    {
      $set: { status: 'cancelled', isActive: false },
    }
  );
}

function summarizePaymentSession(bookings) {
  const first = bookings[0];
  const nonCancelled = bookings.filter((b) => b.status !== 'cancelled');
  const activePool = nonCancelled.length > 0 ? nonCancelled : bookings;
  const totalAmount = activePool.reduce((sum, b) => sum + b.totalPrice, 0);

  let status = 'cancelled';
  if (nonCancelled.some((b) => b.status === 'pending_payment')) {
    status = 'pending_payment';
  } else if (nonCancelled.some((b) => b.status === 'awaiting_verification')) {
    status = 'awaiting_verification';
  } else if (nonCancelled.some((b) => b.status === 'confirmed')) {
    status = 'confirmed';
  } else if (nonCancelled.some((b) => b.status === 'completed')) {
    status = 'completed';
  }

  const paymentContent = first.paymentContent || buildTransferContent(activePool);
  const bank = getPaymentBankConfig();
  const qrUrl = buildVietQrUrl({ amount: totalAmount, addInfo: paymentContent });

  return {
    paymentCode: first.paymentCode,
    paymentContent,
    status,
    totalAmount,
    expiresAt: first.paymentExpiresAt,
    paidAt: nonCancelled.find((b) => b.paidAt)?.paidAt || null,
    qrUrl,
    bank: {
      bankId: bank.bankId,
      accountNo: bank.accountNo,
      accountName: bank.accountName,
    },
    bookings,
  };
}

// TV3: Lấy lưới khung giờ trống của 1 sân theo ngày
export const getAvailability = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { courtId, date = getTodayDateStr() } = req.query;
  if (!courtId) {
    throw new AppError('Thiếu tham số courtId', 400);
  }
  if (!isValidDateStr(date)) {
    throw new AppError('Định dạng ngày không hợp lệ (YYYY-MM-DD)', 400);
  }

  const court = await Court.findById(courtId);
  if (!court) {
    throw new AppError('Không tìm thấy sân thể thao', 404);
  }

  const activeBookings = await Booking.find({
    courtId: court._id,
    date,
    isActive: true,
  }).select('hours');

  const bookedHours = new Set();
  for (const booking of activeBookings) {
    for (const h of booking.hours) {
      bookedHours.add(h);
    }
  }

  const slots = [];
  for (let h = court.openHour; h < court.closeHour; h += 1) {
    const booked = bookedHours.has(h);
    const past = isSlotInPast(date, h);
    let status = 'available';
    if (court.status !== 'active') {
      status = 'maintenance';
    } else if (booked) {
      status = 'booked';
    } else if (past) {
      status = 'past';
    }

    slots.push({
      startHour: h,
      endHour: h + 1,
      label: formatHourRange(h, h + 1),
      price: court.pricePerHour,
      status,
    });
  }

  res.status(200).json({
    courtId: court._id,
    courtName: court.name,
    courtStatus: court.status,
    date,
    openHour: court.openHour,
    closeHour: court.closeHour,
    pricePerHour: court.pricePerHour,
    slots,
  });
});

// TV3: Tạo 1 hoặc nhiều đơn ở trạng thái pending_payment (chờ thanh toán trước qua VietQR)
export const createBookings = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const rawItems = Array.isArray(req.body.items) ? req.body.items : [req.body];

  if (rawItems.length === 0) {
    throw new AppError('Giỏ đặt sân đang trống', 400);
  }
  if (rawItems.length > 12) {
    throw new AppError('Mỗi lần xác nhận chỉ đặt tối đa 12 khung giờ', 400);
  }

  const preparedDocs = [];
  const batchHourKeys = new Set();

  for (const item of rawItems) {
    const { courtId, date, startHour, endHour, note = '' } = item || {};
    if (!courtId || !date || startHour === undefined || endHour === undefined) {
      throw new AppError('Thiếu thông tin sân, ngày hoặc khung giờ đặt', 400);
    }
    if (!isValidDateStr(date)) {
      throw new AppError(`Ngày đặt không hợp lệ: ${date}`, 400);
    }

    const hours = buildHoursArray(startHour, endHour);
    if (!hours) {
      throw new AppError('Khung giờ đặt không hợp lệ', 400);
    }

    const court = await Court.findById(courtId);
    if (!court) {
      throw new AppError('Một sân trong giỏ không còn tồn tại', 404);
    }
    if (court.status !== 'active') {
      throw new AppError(`Sân "${court.name}" hiện đang bảo trì, chưa thể đặt`, 400);
    }
    if (String(court.ownerId) === String(req.user._id)) {
      throw new AppError('Chủ sân không thể tự đặt sân của chính mình', 403);
    }

    const start = Number(startHour);
    const end = Number(endHour);
    if (start < court.openHour || end > court.closeHour) {
      throw new AppError(
        `Sân "${court.name}" chỉ mở cửa từ ${formatHourRange(court.openHour, court.closeHour)}`,
        400
      );
    }
    if (isSlotInPast(date, start)) {
      throw new AppError(
        `Khung giờ ${formatHourRange(start, end)} ngày ${date} đã qua, không thể đặt`,
        400
      );
    }

    for (const h of hours) {
      const key = `${court._id}_${date}_${h}`;
      if (batchHourKeys.has(key)) {
        throw new AppError(
          `Giỏ đặt sân chứa khung giờ bị trùng trên sân "${court.name}" (${date}, ${formatHourRange(h, h + 1)})`,
          409
        );
      }
      batchHourKeys.add(key);
    }

    const conflict = await Booking.findOne({
      courtId: court._id,
      date,
      isActive: true,
      hours: { $in: hours },
    });

    if (conflict) {
      throw new AppError(
        `Sân "${court.name}" khung ${formatHourRange(start, end)} ngày ${date} đã có người đặt`,
        409
      );
    }

    preparedDocs.push({
      courtId: court._id,
      ownerId: court.ownerId,
      courtName: court.name,
      userId: req.user._id,
      customerName: req.user.name,
      date,
      startHour: start,
      endHour: end,
      hours,
      totalPrice: hours.length * court.pricePerHour,
      note: String(note || '').trim(),
      status: 'pending_payment',
      isActive: true,
    });
  }

  const { holdMinutes } = getPaymentBankConfig();
  const paymentCode = generatePaymentCode();
  const paymentContent = buildTransferContent(preparedDocs);
  const paymentExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);

  const created = [];
  try {
    for (const doc of preparedDocs) {
      const saved = await Booking.create({
        ...doc,
        paymentCode,
        paymentContent,
        paymentExpiresAt,
      });
      created.push(saved);
    }
  } catch (err) {
    if (created.length > 0) {
      await Booking.deleteMany({ _id: { $in: created.map((b) => b._id) } });
    }
    throw err;
  }

  const payment = summarizePaymentSession(created);

  res.status(201).json({
    message: `Đã giữ ${created.length} khung giờ. Vui lòng quét mã QR để hoàn tất thanh toán.`,
    bookings: created,
    totalAmount: payment.totalAmount,
    payment,
  });
});

// Lấy thông tin phiên thanh toán VietQR theo paymentCode
export const getPaymentSession = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { paymentCode } = req.params;
  const bookings = await Booking.find({ paymentCode })
    .populate('courtId', 'name district address sportType pricePerHour')
    .sort({ date: 1, startHour: 1 });

  if (bookings.length === 0) {
    throw new AppError('Không tìm thấy phiên thanh toán này', 404);
  }

  const isOwnerOrCustomer = bookings.some(
    (b) =>
      String(b.userId) === String(req.user._id) ||
      String(b.ownerId) === String(req.user._id)
  );
  if (!isOwnerOrCustomer) {
    throw new AppError('Bạn không có quyền xem phiên thanh toán này', 403);
  }

  res.status(200).json({
    payment: summarizePaymentSession(bookings),
  });
});

// Khách báo "Tôi đã chuyển khoản" -> chuyển sang awaiting_verification chờ chủ sân duyệt
export const markPaymentTransferred = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { paymentCode } = req.params;
  const bookings = await Booking.find({ paymentCode, userId: req.user._id });
  if (bookings.length === 0) {
    throw new AppError('Không tìm thấy đơn thanh toán của bạn', 404);
  }

  const pending = bookings.filter((b) => b.status === 'pending_payment');
  if (pending.length === 0) {
    throw new AppError('Đơn này đã được xác nhận, đang chờ duyệt hoặc đã hết hạn hủy', 400);
  }

  await Booking.updateMany(
    { _id: { $in: pending.map((b) => b._id) } },
    { $set: { status: 'awaiting_verification' } }
  );

  const updated = await Booking.find({ paymentCode })
    .populate('courtId', 'name district address sportType pricePerHour')
    .sort({ date: 1, startHour: 1 });

  res.status(200).json({
    message: 'Đã ghi nhận bạn đã chuyển khoản. Chủ sân sẽ kiểm tra và xác nhận đơn ngay!',
    payment: summarizePaymentSession(updated),
  });
});

// Nút xác nhận thanh toán nhanh cho chế độ demo chạy local
export const confirmPaymentDemo = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { paymentCode } = req.params;
  const bookings = await Booking.find({ paymentCode, userId: req.user._id });
  if (bookings.length === 0) {
    throw new AppError('Không tìm thấy đơn thanh toán của bạn', 404);
  }

  const eligible = bookings.filter((b) => ACTIVE_PENDING_STATUSES.includes(b.status));
  if (eligible.length === 0) {
    throw new AppError('Đơn này không còn ở trạng thái chờ thanh toán', 400);
  }

  const paidAt = new Date();
  await Booking.updateMany(
    { _id: { $in: eligible.map((b) => b._id) } },
    { $set: { status: 'confirmed', paidAt } }
  );

  const updated = await Booking.find({ paymentCode })
    .populate('courtId', 'name district address sportType pricePerHour')
    .sort({ date: 1, startHour: 1 });

  res.status(200).json({
    message: 'Xác nhận thanh toán thành công! Khung giờ của bạn đã được giữ chính thức.',
    payment: summarizePaymentSession(updated),
  });
});

// Khách hủy toàn bộ phiên chờ thanh toán để giải phóng khung giờ ngay
export const cancelPaymentSession = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { paymentCode } = req.params;
  const bookings = await Booking.find({ paymentCode, userId: req.user._id });
  if (bookings.length === 0) {
    throw new AppError('Không tìm thấy đơn thanh toán của bạn', 404);
  }

  const eligible = bookings.filter((b) => ACTIVE_PENDING_STATUSES.includes(b.status));
  if (eligible.length === 0) {
    throw new AppError('Không có khung giờ chờ thanh toán nào để hủy', 400);
  }

  await Booking.updateMany(
    { _id: { $in: eligible.map((b) => b._id) } },
    { $set: { status: 'cancelled', isActive: false } }
  );

  const updated = await Booking.find({ paymentCode })
    .populate('courtId', 'name district address sportType pricePerHour')
    .sort({ date: 1, startHour: 1 });

  res.status(200).json({
    message: 'Đã hủy đơn chờ thanh toán và giải phóng khung giờ.',
    payment: summarizePaymentSession(updated),
  });
});

// Chủ sân duyệt đã nhận tiền cho 1 đơn -> chuyển sang confirmed
export const confirmBookingPayment = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt sân', 404);
  }
  if (String(booking.ownerId) !== String(req.user._id)) {
    throw new AppError('Chỉ chủ sân mới có quyền xác nhận thanh toán đơn này', 403);
  }
  if (!ACTIVE_PENDING_STATUSES.includes(booking.status)) {
    throw new AppError('Đơn này không ở trạng thái chờ thanh toán hoặc chờ duyệt', 400);
  }

  booking.status = 'confirmed';
  booking.paidAt = new Date();
  await booking.save();

  res.status(200).json({
    message: 'Đã xác nhận nhận tiền thành công',
    booking,
  });
});

// TV4: Lịch sử đặt sân của khách hàng
export const getMyBookings = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { status, page = 1, limit = 10 } = req.query;
  const filter = { userId: req.user._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [data, total] = await Promise.all([
    Booking.find(filter)
      .populate('courtId', 'name district sportType imageUrl pricePerHour openHour closeHour status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json({
    data,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// TV4: Danh sách đơn đặt trên các sân của chủ sân
export const getOwnerBookings = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const { courtId, status, date } = req.query;
  const filter = { ownerId: req.user._id };
  if (courtId && courtId !== 'all') filter.courtId = courtId;
  if (status && status !== 'all') filter.status = status;
  if (date) filter.date = date;

  const data = await Booking.find(filter)
    .populate('userId', 'name phone email')
    .sort({ date: -1, startHour: -1 })
    .limit(100);

  res.status(200).json({ data });
});

// TV3: Sửa ghi chú hoặc đổi khung giờ đơn đặt
export const updateBooking = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt sân', 404);
  }
  if (String(booking.userId) !== String(req.user._id)) {
    throw new AppError('Bạn chỉ có thể chỉnh sửa đơn đặt sân của chính mình', 403);
  }
  if (!['pending_payment', 'confirmed'].includes(booking.status)) {
    throw new AppError('Chỉ có thể chỉnh sửa đơn đang chờ thanh toán hoặc đã xác nhận', 400);
  }
  if (isSlotInPast(booking.date, booking.startHour)) {
    throw new AppError('Không thể chỉnh sửa đơn đã bắt đầu hoặc đã qua giờ', 400);
  }

  const nextDate = req.body.date !== undefined ? req.body.date : booking.date;
  const nextStart = req.body.startHour !== undefined ? Number(req.body.startHour) : booking.startHour;
  const nextEnd = req.body.endHour !== undefined ? Number(req.body.endHour) : booking.endHour;
  const nextNote = req.body.note !== undefined ? String(req.body.note).trim() : booking.note;

  const scheduleChanged =
    nextDate !== booking.date || nextStart !== booking.startHour || nextEnd !== booking.endHour;

  if (scheduleChanged) {
    if (!isValidDateStr(nextDate)) {
      throw new AppError('Ngày đổi lịch không hợp lệ (YYYY-MM-DD)', 400);
    }
    const nextHours = buildHoursArray(nextStart, nextEnd);
    if (!nextHours) {
      throw new AppError('Khung giờ mới không hợp lệ', 400);
    }

    const court = await Court.findById(booking.courtId);
    if (!court || court.status !== 'active') {
      throw new AppError('Sân hiện không khả dụng để đổi lịch', 400);
    }
    if (nextStart < court.openHour || nextEnd > court.closeHour) {
      throw new AppError(
        `Sân chỉ mở cửa từ ${formatHourRange(court.openHour, court.closeHour)}`,
        400
      );
    }
    if (isSlotInPast(nextDate, nextStart)) {
      throw new AppError('Không thể đổi sang khung giờ trong quá khứ', 400);
    }

    const conflict = await Booking.findOne({
      _id: { $ne: booking._id },
      courtId: booking.courtId,
      date: nextDate,
      isActive: true,
      hours: { $in: nextHours },
    });
    if (conflict) {
      throw new AppError(
        `Khung giờ ${formatHourRange(nextStart, nextEnd)} ngày ${nextDate} đã có người đặt`,
        409
      );
    }

    booking.date = nextDate;
    booking.startHour = nextStart;
    booking.endHour = nextEnd;
    booking.hours = nextHours;
    booking.totalPrice = nextHours.length * court.pricePerHour;
    if (booking.status === 'pending_payment') {
      booking.paymentContent = buildTransferContent(booking);
    }
  }

  booking.note = nextNote;
  await booking.save();

  res.status(200).json({
    message: 'Cập nhật đơn đặt sân thành công',
    booking,
  });
});

// TV3: Hủy đơn đặt sân và giải phóng khung giờ ngay lập tức
export const cancelBooking = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt sân', 404);
  }

  const isBookingOwner = String(booking.userId) === String(req.user._id);
  const isCourtOwner = String(booking.ownerId) === String(req.user._id);

  if (!isBookingOwner && !isCourtOwner) {
    throw new AppError('Bạn không có quyền hủy đơn đặt sân này', 403);
  }
  if (!CANCELLABLE_STATUSES.includes(booking.status)) {
    throw new AppError('Chỉ có thể hủy đơn chưa hoàn thành và chưa bị hủy', 400);
  }

  if (!isCourtOwner && isSlotInPast(booking.date, booking.startHour)) {
    throw new AppError('Không thể hủy đơn đã bắt đầu hoặc đã qua giờ', 400);
  }

  booking.status = 'cancelled';
  booking.isActive = false;
  await booking.save();

  res.status(200).json({
    message: 'Đã hủy đơn đặt sân thành công',
    booking,
  });
});

// Chủ sân đánh dấu hoàn thành đơn
export const completeBooking = asyncHandler(async (req, res) => {
  await expireStalePendingBookings();

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt sân', 404);
  }
  if (String(booking.ownerId) !== String(req.user._id)) {
    throw new AppError('Chỉ chủ sân mới có quyền hoàn thành đơn này', 403);
  }
  if (booking.status !== 'confirmed') {
    throw new AppError('Chỉ có thể hoàn thành đơn đã xác nhận thanh toán', 400);
  }

  booking.status = 'completed';
  await booking.save();

  res.status(200).json({
    message: 'Đã đánh dấu hoàn thành đơn đặt sân',
    booking,
  });
});
