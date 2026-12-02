import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Court',
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    courtName: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: String,
      required: [true, 'Vui lòng chọn ngày đặt sân'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày phải là YYYY-MM-DD'],
    },
    startHour: {
      type: Number,
      required: true,
      min: 0,
      max: 23,
    },
    endHour: {
      type: Number,
      required: true,
      min: 1,
      max: 24,
      validate: {
        validator(val) {
          return val > this.startHour;
        },
        message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu',
      },
    },
    hours: {
      type: [Number],
      required: true,
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length > 0;
        },
        message: 'Khung giờ đặt không hợp lệ',
      },
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Ghi chú tối đa 300 ký tự'],
    },
    status: {
      type: String,
      enum: ['pending_payment', 'awaiting_verification', 'confirmed', 'completed', 'cancelled'],
      default: 'pending_payment',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    paymentCode: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    paymentContent: {
      type: String,
      default: '',
      trim: true,
    },
    paymentExpiresAt: {
      type: Date,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Chặn đặt trùng bất kỳ giờ nào trên cùng sân và ngày khi đơn chưa bị hủy
bookingSchema.index(
  { courtId: 1, date: 1, hours: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ ownerId: 1, date: 1 });

export default mongoose.model('Booking', bookingSchema);
