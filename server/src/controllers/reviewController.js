import Court from '../models/Court.js';
import Review from '../models/Review.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const getCourtReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ courtId: req.params.courtId })
    .populate('userId', 'name role')
    .sort({ createdAt: -1 });

  res.status(200).json({ data: reviews });
});

export const createReview = asyncHandler(async (req, res) => {
  const { courtId, rating, comment } = req.body;
  if (!courtId || rating === undefined || !comment) {
    throw new AppError('Vui lòng chọn số sao và nhập nội dung đánh giá', 400);
  }

  const court = await Court.findById(courtId);
  if (!court) {
    throw new AppError('Không tìm thấy sân để đánh giá', 404);
  }
  if (String(court.ownerId) === String(req.user._id)) {
    throw new AppError('Chủ sân không thể tự đánh giá sân của chính mình', 403);
  }

  const review = await Review.create({
    courtId: court._id,
    userId: req.user._id,
    rating: Number(rating),
    comment,
  });

  await Review.recalculateCourtRating(court._id);
  await review.populate('userId', 'name role');

  res.status(201).json({
    message: 'Gửi đánh giá thành công',
    review,
  });
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Không tìm thấy đánh giá', 404);
  }
  if (String(review.userId) !== String(req.user._id)) {
    throw new AppError('Bạn chỉ có thể chỉnh sửa đánh giá của chính mình', 403);
  }

  if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
  if (req.body.comment !== undefined) review.comment = req.body.comment;

  await review.save();
  await Review.recalculateCourtRating(review.courtId);
  await review.populate('userId', 'name role');

  res.status(200).json({
    message: 'Cập nhật đánh giá thành công',
    review,
  });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Không tìm thấy đánh giá', 404);
  }
  if (String(review.userId) !== String(req.user._id)) {
    throw new AppError('Bạn chỉ có thể xóa đánh giá của chính mình', 403);
  }

  const { courtId } = review;
  await Review.findByIdAndDelete(review._id);
  await Review.recalculateCourtRating(courtId);

  res.status(200).json({ message: 'Đã xóa đánh giá thành công' });
});
