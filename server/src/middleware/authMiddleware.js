import mongoose from 'mongoose';
import User from '../models/User.js';
import { AppError, asyncHandler } from './errorHandler.js';

// shortcut: dùng header x-user-id tạm thời để xác thực theo yêu cầu chưa làm JWT, nâng cấp lên Authorization: Bearer <jwt> ở giai đoạn nâng cao
export const attachUser = asyncHandler(async (req, _res, next) => {
  const userId = req.header('x-user-id');
  if (!userId) return next();

  if (!mongoose.isValidObjectId(userId)) {
    return next(new AppError('Phiên đăng nhập không hợp lệ', 401));
  }

  const user = await User.findById(userId).select('-password');
  if (user) {
    req.user = user;
  }
  next();
});

export function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Vui lòng đăng nhập để thực hiện thao tác này', 401));
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Vui lòng đăng nhập để thực hiện thao tác này', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Bạn không có quyền thực hiện thao tác này', 403));
    }
    next();
  };
}
