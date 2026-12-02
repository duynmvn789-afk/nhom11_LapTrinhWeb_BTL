import mongoose from 'mongoose';

export const SPORT_TYPES = ['football', 'badminton', 'pickleball', 'tennis', 'basketball'];

const courtSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vui lòng nhập tên sân'],
      trim: true,
      minlength: [3, 'Tên sân phải có ít nhất 3 ký tự'],
      maxlength: [120, 'Tên sân tối đa 120 ký tự'],
    },
    sportType: {
      type: String,
      required: [true, 'Vui lòng chọn môn thể thao'],
      enum: {
        values: SPORT_TYPES,
        message: 'Môn thể thao không hợp lệ',
      },
    },
    district: {
      type: String,
      required: [true, 'Vui lòng nhập khu vực/quận'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Vui lòng nhập địa chỉ cụ thể'],
      trim: true,
    },
    pricePerHour: {
      type: Number,
      required: [true, 'Vui lòng nhập giá thuê theo giờ'],
      min: [20000, 'Giá thuê tối thiểu 20.000đ/giờ'],
      max: [10000000, 'Giá thuê không hợp lệ'],
    },
    openHour: {
      type: Number,
      default: 6,
      min: [0, 'Giờ mở cửa từ 0 đến 23'],
      max: [23, 'Giờ mở cửa từ 0 đến 23'],
    },
    closeHour: {
      type: Number,
      default: 22,
      min: [1, 'Giờ đóng cửa từ 1 đến 24'],
      max: [24, 'Giờ đóng cửa từ 1 đến 24'],
      validate: {
        validator(val) {
          return val > this.openHour;
        },
        message: 'Giờ đóng cửa phải lớn hơn giờ mở cửa',
      },
    },
    amenities: {
      type: [String],
      default: ['Đèn chiếu sáng', 'Bãi gửi xe'],
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Mô tả tối đa 1000 ký tự'],
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'maintenance'],
        message: 'Trạng thái sân không hợp lệ',
      },
      default: 'active',
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

courtSchema.index({ sportType: 1, district: 1, pricePerHour: 1 });
courtSchema.index({ ownerId: 1 });

export default mongoose.model('Court', courtSchema);
