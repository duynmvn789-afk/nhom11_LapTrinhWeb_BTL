import mongoose from 'mongoose';
import Court from './Court.js';

const reviewSchema = new mongoose.Schema(
  {
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Court',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Vui lòng chọn số sao từ 1 đến 5'],
      min: [1, 'Số sao tối thiểu là 1'],
      max: [5, 'Số sao tối đa là 5'],
    },
    comment: {
      type: String,
      required: [true, 'Vui lòng nhập nội dung đánh giá'],
      trim: true,
      minlength: [3, 'Nội dung đánh giá tối thiểu 3 ký tự'],
      maxlength: [500, 'Nội dung đánh giá tối đa 500 ký tự'],
    },
  },
  { timestamps: true }
);

reviewSchema.index({ courtId: 1, userId: 1 }, { unique: true });

reviewSchema.statics.recalculateCourtRating = async function recalculateCourtRating(courtId) {
  const objectId = typeof courtId === 'string' ? new mongoose.Types.ObjectId(courtId) : courtId;
  const stats = await this.aggregate([
    { $match: { courtId: objectId } },
    {
      $group: {
        _id: '$courtId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Court.findByIdAndUpdate(objectId, {
      averageRating: Math.round(stats[0].avgRating * 10) / 10,
      reviewCount: stats[0].count,
    });
  } else {
    await Court.findByIdAndUpdate(objectId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }
};

export default mongoose.model('Review', reviewSchema);
