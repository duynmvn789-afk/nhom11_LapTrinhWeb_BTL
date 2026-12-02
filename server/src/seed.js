import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Court from './models/Court.js';
import Booking from './models/Booking.js';
import Review from './models/Review.js';
import { addDaysStr, buildHoursArray } from './utils/time.js';
import { buildTransferContent, generatePaymentCode } from './utils/payment.js';

const SAMPLE_COURTS = [
  {
    name: 'Sân Bóng Cỏ Nhân Tạo Mỹ Đình 7v7',
    sportType: 'football',
    district: 'Nam Từ Liêm',
    address: 'Số 18 Lê Đức Thọ, Mỹ Đình 2, Nam Từ Liêm, Hà Nội',
    pricePerHour: 350000,
    openHour: 6,
    closeHour: 23,
    amenities: ['Đèn LED chống chói', 'Bãi gửi xe rộng', 'Nước uống miễn phí', 'Phòng thay đồ', 'Áo bib'],
    imageUrl: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=900&q=80',
    description: 'Mặt cỏ nhân tạo FIFA mới thay đầu năm, thoát nước nhanh, hệ thống đèn LED tiêu chuẩn cho các trận giao hữu buổi tối.',
    status: 'active',
  },
  {
    name: 'Cụm Sân Cầu Lông Thăng Long Arena',
    sportType: 'badminton',
    district: 'Cầu Giấy',
    address: 'Ngõ 68 Trần Thái Tông, Dịch Vọng Hậu, Cầu Giấy, Hà Nội',
    pricePerHour: 120000,
    openHour: 6,
    closeHour: 22,
    amenities: ['Thảm PVC Yonex', 'Điều hòa thoáng khí', 'Cho thuê vợt', 'Bãi gửi xe'],
    imageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80',
    description: 'Nhà thi đấu trần cao 11m, ánh sáng không lóa mắt, thảm tiêu chuẩn chống trượt phù hợp cả tập luyện lẫn thi đấu phong trào.',
    status: 'active',
  },
  {
    name: 'Pickleball Club Thanh Xuân Pro',
    sportType: 'pickleball',
    district: 'Thanh Xuân',
    address: '102 Ngụy Như Kon Tum, Nhân Chính, Thanh Xuân, Hà Nội',
    pricePerHour: 180000,
    openHour: 6,
    closeHour: 22,
    amenities: ['Mặt sân Acrylic 6 lớp', 'Mái che di động', 'Cho thuê vợt & bóng', 'Khu nghỉ ngơi'],
    imageUrl: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=80',
    description: 'Cụm 6 sân Pickleball chuẩn quốc tế có mái che nắng mưa, cộng đồng chơi sôi nổi mỗi buổi chiều tối.',
    status: 'active',
  },
  {
    name: 'Sân Tennis Công Viên Thống Nhất',
    sportType: 'tennis',
    district: 'Hai Bà Trưng',
    address: '354A Lê Duẩn, Phương Liên, Hai Bà Trưng, Hà Nội',
    pricePerHour: 260000,
    openHour: 6,
    closeHour: 22,
    amenities: ['Sân cứng chuẩn ITF', 'Lưới chắn gió', 'Phòng tắm nóng lạnh', 'Căng tin'],
    imageUrl: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=900&q=80',
    description: 'Không gian nhiều cây xanh thoáng mát, mặt sân bảo dưỡng định kỳ hàng quý, thuận tiện đỗ ô tô.',
    status: 'active',
  },
  {
    name: 'Sân Bóng Rổ Đống Đa Hoop House',
    sportType: 'basketball',
    district: 'Đống Đa',
    address: '27 Huỳnh Thúc Kháng, Láng Hạ, Đống Đa, Hà Nội',
    pricePerHour: 220000,
    openHour: 7,
    closeHour: 22,
    amenities: ['Sàn gỗ trong nhà', 'Bảng rổ kính cường lực', 'Bảng điểm điện tử', 'Nước mát'],
    imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=900&q=80',
    description: 'Sân bóng rổ trong nhà full-court 5v5 chuẩn kích thước, sàn giảm chấn bảo vệ cổ chân.',
    status: 'active',
  },
  {
    name: 'Sân Bóng Mini Cầu Giấy 5v5',
    sportType: 'football',
    district: 'Cầu Giấy',
    address: 'Số 9 Thành Thái, Dịch Vọng, Cầu Giấy, Hà Nội',
    pricePerHour: 280000,
    openHour: 6,
    closeHour: 23,
    amenities: ['Đèn chiếu sáng', 'Trọng tài theo yêu cầu', 'Gửi xe máy miễn phí', 'Quầy nước'],
    imageUrl: 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=900&q=80',
    description: 'Vị trí trung tâm Cầu Giấy, dễ đi lại cho sinh viên và dân văn phòng đặt đá giao hữu sau giờ làm.',
    status: 'active',
  },
  {
    name: 'Pickleball Riverside Hoàng Mai',
    sportType: 'pickleball',
    district: 'Hoàng Mai',
    address: '88 Tam Trinh, Mai Động, Hoàng Mai, Hà Nội',
    pricePerHour: 150000,
    openHour: 6,
    closeHour: 22,
    amenities: ['Đèn LED', 'Bãi đỗ xe ô tô', 'Thuê vợt giá sinh viên', 'Wifi miễn phí'],
    imageUrl: 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=900&q=80',
    description: 'Giá mềm cho sinh viên, đặt theo nhóm cực lợi, mặt sân mới kẻ vạch sắc nét.',
    status: 'active',
  },
  {
    name: 'Sân Cầu Lông Bách Khoa Indoor',
    sportType: 'badminton',
    district: 'Hai Bà Trưng',
    address: '42 Tạ Quang Bửu, Bách Khoa, Hai Bà Trưng, Hà Nội',
    pricePerHour: 110000,
    openHour: 6,
    closeHour: 22,
    amenities: ['Thảm tiêu chuẩn', 'Quạt thông gió', 'Bãi gửi xe'],
    imageUrl: 'https://images.unsplash.com/photo-1613918431703-aa50889e3be8?auto=format&fit=crop&w=900&q=80',
    description: 'Đang nâng cấp hệ thống đèn mới, dự kiến hoạt động lại cuối tuần.',
    status: 'maintenance',
  },
];

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  await Promise.all([
    Review.deleteMany({}),
    Booking.deleteMany({}),
    Court.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [owner, customer1, customer2] = await User.create([
    {
      name: 'Nguyễn Minh Quân (Chủ sân)',
      email: 'owner@sannhanh.vn',
      password: 'password123',
      phone: '0912345678',
      role: 'owner',
    },
    {
      name: 'Trần Hoàng Nam',
      email: 'khach1@sannhanh.vn',
      password: 'password123',
      phone: '0987654321',
      role: 'customer',
    },
    {
      name: 'Lê Thu Hà',
      email: 'khach2@sannhanh.vn',
      password: 'password123',
      phone: '0978112233',
      role: 'customer',
    },
  ]);

  const courts = await Court.create(
    SAMPLE_COURTS.map((c) => ({ ...c, ownerId: owner._id }))
  );

  const bookingFixtures = [
    { court: courts[0], user: customer1, offset: -6, start: 18, end: 20, status: 'completed', note: 'Đá giao hữu lớp CNTT' },
    { court: courts[1], user: customer2, offset: -5, start: 17, end: 19, status: 'completed', note: 'Thuê thêm 2 vợt' },
    { court: courts[2], user: customer1, offset: -4, start: 19, end: 20, status: 'completed', note: '' },
    { court: courts[3], user: customer2, offset: -3, start: 7, end: 9, status: 'completed', note: 'Đánh đôi sáng sớm' },
    { court: courts[4], user: customer1, offset: -2, start: 18, end: 20, status: 'completed', note: 'CLB Bóng rổ' },
    { court: courts[0], user: customer2, offset: -1, start: 20, end: 21, status: 'cancelled', note: 'Trời mưa xin hủy' },
    { court: courts[5], user: customer1, offset: -1, start: 17, end: 19, status: 'completed', note: '' },
    { court: courts[0], user: customer1, offset: 1, start: 18, end: 20, status: 'confirmed', note: 'Đặt trước cho đội bóng' },
    { court: courts[1], user: customer2, offset: 1, start: 19, end: 21, status: 'awaiting_verification', note: 'Đã chuyển khoản BIDV, nhờ chủ sân duyệt' },
    { court: courts[2], user: customer1, offset: 2, start: 17, end: 19, status: 'confirmed', note: 'Nhóm 4 người chơi Pickleball' },
  ];

  await Booking.create(
    bookingFixtures.map((f) => {
      const hours = buildHoursArray(f.start, f.end);
      const date = addDaysStr(f.offset);
      const doc = {
        courtId: f.court._id,
        ownerId: owner._id,
        courtName: f.court.name,
        userId: f.user._id,
        customerName: f.user.name,
        date,
        startHour: f.start,
        endHour: f.end,
        hours,
        totalPrice: hours.length * f.court.pricePerHour,
        note: f.note,
        status: f.status,
        isActive: f.status !== 'cancelled',
        paymentCode: generatePaymentCode(),
        paidAt: ['confirmed', 'completed'].includes(f.status) ? new Date() : null,
      };
      doc.paymentContent = buildTransferContent(doc);
      return doc;
    })
  );

  const reviewFixtures = [
    { court: courts[0], user: customer1, rating: 5, comment: 'Cỏ êm, đèn rất sáng, chủ sân hỗ trợ nhiệt tình.' },
    { court: courts[0], user: customer2, rating: 4, comment: 'Sân đẹp và rộng, cuối tuần nên đặt sớm để giữ khung giờ vàng.' },
    { court: courts[1], user: customer2, rating: 5, comment: 'Thảm sạch, trần cao, đánh buổi tối không bị chói đèn.' },
    { court: courts[2], user: customer1, rating: 5, comment: 'Sân Pickleball chuẩn đẹp, có mái che nên yên tâm không lo mưa.' },
    { court: courts[3], user: customer2, rating: 4, comment: 'Sân thoáng mát gần công viên, có chỗ gửi ô tô rất tiện.' },
    { court: courts[4], user: customer1, rating: 5, comment: 'Sàn gỗ bám tốt, bảng rổ chắc chắn, rất xứng đáng giá tiền.' },
    { court: courts[5], user: customer1, rating: 4, comment: 'Sân 5 người gọn đẹp, giá hợp lý cho sinh viên.' },
    { court: courts[6], user: customer2, rating: 4, comment: 'Giá mềm, mặt sân mới, dễ đặt giờ.' },
  ];

  await Review.create(
    reviewFixtures.map((r) => ({
      courtId: r.court._id,
      userId: r.user._id,
      rating: r.rating,
      comment: r.comment,
    }))
  );

  await Promise.all(courts.map((c) => Review.recalculateCourtRating(c._id)));

  console.log('Seed dữ liệu SânNhanh thành công!');
  console.log('Tài khoản Chủ sân: owner@sannhanh.vn / password123');
  console.log('Tài khoản Khách 1: khach1@sannhanh.vn / password123');
  console.log('Tài khoản Khách 2: khach2@sannhanh.vn / password123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Lỗi seed dữ liệu:', err);
  process.exit(1);
});
