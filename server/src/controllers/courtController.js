import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { isSlotInPast } from '../utils/time.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// TV4: Tìm kiếm, lọc, sắp xếp và phân trang sân
export const listCourts = asyncHandler(async (req, res) => {
  const {
    search,
    sport,
    district,
    minPrice,
    maxPrice,
    status,
    ownerId,
    sort = 'newest',
    page = 1,
    limit = 6,
  } = req.query;

  const filter = {};

  if (ownerId) {
    filter.ownerId = ownerId;
  }
  if (status && status !== 'all') {
    filter.status = status;
  } else if (!ownerId && status !== 'all') {
    filter.status = 'active';
  }

  if (sport && sport !== 'all') {
    filter.sportType = sport;
  }
  if (district && district !== 'all') {
    filter.district = district;
  }

  if (minPrice !== undefined && minPrice !== '') {
    const min = Number(minPrice);
    if (!Number.isNaN(min)) filter.pricePerHour = { ...filter.pricePerHour, $gte: min };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const max = Number(maxPrice);
    if (!Number.isNaN(max)) filter.pricePerHour = { ...filter.pricePerHour, $lte: max };
  }

  if (search && String(search).trim() !== '') {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { name: regex },
      { district: regex },
      { address: regex },
      { description: regex },
    ];
  }

  const sortMap = {
    price_asc: { pricePerHour: 1 },
    price_desc: { pricePerHour: -1 },
    rating_desc: { averageRating: -1, reviewCount: -1 },
    newest: { createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 6));
  const skip = (pageNum - 1) * limitNum;

  const [data, total, districts] = await Promise.all([
    Court.find(filter)
      .populate('ownerId', 'name phone email')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum),
    Court.countDocuments(filter),
    Court.distinct('district'),
  ]);

  res.status(200).json({
    data,
    districts: districts.sort(),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getCourtById = asyncHandler(async (req, res) => {
  const court = await Court.findById(req.params.id).populate('ownerId', 'name phone email');
  if (!court) {
    throw new AppError('Không tìm thấy sân thể thao này', 404);
  }
  res.status(200).json({ court });
});

// TV2: CRUD sân cho Chủ sân
export const createCourt = asyncHandler(async (req, res) => {
  const {
    name,
    sportType,
    district,
    address,
    pricePerHour,
    openHour = 6,
    closeHour = 22,
    amenities,
    imageUrl,
    description,
    status = 'active',
  } = req.body;

  const parsedAmenities = Array.isArray(amenities)
    ? amenities.map((a) => String(a).trim()).filter(Boolean)
    : typeof amenities === 'string'
      ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
      : undefined;

  const court = await Court.create({
    name,
    sportType,
    district,
    address,
    pricePerHour: Number(pricePerHour),
    openHour: Number(openHour),
    closeHour: Number(closeHour),
    ...(parsedAmenities ? { amenities: parsedAmenities } : {}),
    imageUrl: imageUrl || '',
    description: description || '',
    status,
    ownerId: req.user._id,
  });

  res.status(201).json({
    message: 'Thêm sân mới thành công',
    court,
  });
});

export const updateCourt = asyncHandler(async (req, res) => {
  const court = await Court.findById(req.params.id);
  if (!court) {
    throw new AppError('Không tìm thấy sân thể thao', 404);
  }
  if (String(court.ownerId) !== String(req.user._id)) {
    throw new AppError('Bạn chỉ có thể chỉnh sửa sân thuộc quyền quản lý của mình', 403);
  }

  const fields = [
    'name',
    'sportType',
    'district',
    'address',
    'pricePerHour',
    'openHour',
    'closeHour',
    'imageUrl',
    'description',
    'status',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      court[field] = ['pricePerHour', 'openHour', 'closeHour'].includes(field)
        ? Number(req.body[field])
        : req.body[field];
    }
  }

  if (req.body.amenities !== undefined) {
    court.amenities = Array.isArray(req.body.amenities)
      ? req.body.amenities.map((a) => String(a).trim()).filter(Boolean)
      : String(req.body.amenities)
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean);
  }

  await court.save();

  res.status(200).json({
    message: 'Cập nhật thông tin sân thành công',
    court,
  });
});

export const updateCourtStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'maintenance'].includes(status)) {
    throw new AppError('Trạng thái sân chỉ chấp nhận active hoặc maintenance', 400);
  }

  const court = await Court.findById(req.params.id);
  if (!court) {
    throw new AppError('Không tìm thấy sân thể thao', 404);
  }
  if (String(court.ownerId) !== String(req.user._id)) {
    throw new AppError('Bạn không có quyền thay đổi trạng thái sân này', 403);
  }

  court.status = status;
  await court.save();

  res.status(200).json({
    message: status === 'active' ? 'Đã mở hoạt động lại sân' : 'Đã chuyển sân sang trạng thái bảo trì',
    court,
  });
});

export const deleteCourt = asyncHandler(async (req, res) => {
  const court = await Court.findById(req.params.id);
  if (!court) {
    throw new AppError('Không tìm thấy sân thể thao', 404);
  }
  if (String(court.ownerId) !== String(req.user._id)) {
    throw new AppError('Bạn không có quyền xóa sân này', 403);
  }

  const activeBookings = await Booking.find({
    courtId: court._id,
    status: { $in: ['pending_payment', 'awaiting_verification', 'confirmed'] },
    isActive: true,
  });
  const hasUpcoming = activeBookings.some((b) => !isSlotInPast(b.date, b.startHour));
  if (hasUpcoming) {
    throw new AppError(
      'Không thể xóa sân vì vẫn còn đơn đặt sắp tới. Vui lòng hủy hoặc hoàn thành đơn trước.',
      409
    );
  }

  await Review.deleteMany({ courtId: court._id });
  await Court.findByIdAndDelete(court._id);

  res.status(200).json({ message: 'Đã xóa sân thành công' });
});
