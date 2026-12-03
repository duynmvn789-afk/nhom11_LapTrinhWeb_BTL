import User from '../models/User.js';
import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { isSlotInPast } from '../utils/time.js';

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ user: req.user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, currentPassword, password } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản', 404);
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (password !== undefined && String(password).trim() !== '') {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new AppError('Mật khẩu hiện tại không chính xác', 401);
    }
    user.password = password;
  }

  await user.save();

  res.status(200).json({
    message: 'Cập nhật hồ sơ thành công',
    user: user.toPublicJSON(),
  });
});

export const deleteMe = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  if (req.user.role === 'owner') {
    const ownedCourts = await Court.countDocuments({ ownerId: userId });
    if (ownedCourts > 0) {
      throw new AppError(
        'Bạn vẫn còn sân đang quản lý. Vui lòng xóa hết sân trước khi xóa tài khoản.',
        409
      );
    }
  }

  // Hủy toàn bộ đơn đặt sắp tới của tài khoản (áp dụng cho cả khách và chủ sân từng đặt sân khác)
  const activeBookings = await Booking.find({
    userId,
    status: { $in: ['pending_payment', 'awaiting_verification', 'confirmed'] },
    isActive: true,
  });
  const futureIds = activeBookings
    .filter((b) => !isSlotInPast(b.date, b.startHour))
    .map((b) => b._id);

  if (futureIds.length > 0) {
    await Booking.updateMany(
      { _id: { $in: futureIds } },
      { $set: { status: 'cancelled', isActive: false } }
    );
  }

  const userReviews = await Review.find({ userId }).select('courtId');
  if (userReviews.length > 0) {
    const affectedCourtIds = [...new Set(userReviews.map((r) => String(r.courtId)))];
    await Review.deleteMany({ userId });
    await Promise.all(affectedCourtIds.map((cid) => Review.recalculateCourtRating(cid)));
  }

  await User.findByIdAndDelete(userId);

  res.status(200).json({ message: 'Đã xóa tài khoản thành công' });
});
