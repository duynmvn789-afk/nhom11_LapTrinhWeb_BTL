export class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function notFound(req, res, next) {
  next(new AppError(`Không tìm thấy đường dẫn: ${req.originalUrl}`, 404));
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi hệ thống máy chủ';
  let errors = err.errors || undefined;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `ID không hợp lệ cho trường ${err.path}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors).map((e) => e.message);
    message = details[0] || 'Dữ liệu đầu vào không hợp lệ';
    errors = details;
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token xác thực không hợp lệ';
  } else if (err.code === 11000) {
    statusCode = 409;
    const keyPattern = err.keyPattern || {};
    if (keyPattern.email) {
      message = 'Email này đã được đăng ký';
    } else if (keyPattern.hours || (keyPattern.courtId && keyPattern.date)) {
      message = 'Khung giờ bạn chọn đã có người đặt trước đó';
    } else if (keyPattern.courtId && keyPattern.userId) {
      message = 'Bạn đã đánh giá sân này rồi, hãy chỉnh sửa đánh giá hiện có';
    } else {
      message = 'Dữ liệu bị trùng lặp';
    }
  }

  const payload = { message };
  if (errors) payload.errors = errors;
  res.status(statusCode).json(payload);
}
