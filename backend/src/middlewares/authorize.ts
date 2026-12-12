import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { UserRole } from '../types';
import User from '../models/User';

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized('احراز هویت الزامی است'));
    }

    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('شما دسترسی لازم برای انجام این عملیات را ندارید'));
    }

    next();
  };
};

// Shortcuts
export const adminOnly = authorize(UserRole.ADMIN);
export const studentOnly = authorize(UserRole.STUDENT, UserRole.ADMIN);

// Instructor authorization - checks both role AND approval status
export const instructorOnly = async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) {
    return next(ApiError.unauthorized('احراز هویت الزامی است'));
  }

  // Admin always has access
  if (req.user.role === UserRole.ADMIN) {
    return next();
  }

  // Must have instructor role
  if (req.user.role !== UserRole.INSTRUCTOR) {
    return next(ApiError.forbidden('شما دسترسی لازم برای انجام این عملیات را ندارید'));
  }

  // Check if instructor is approved
  const user = await User.findById(req.user._id).select('instructorProfile.isApproved');
  if (!user?.instructorProfile?.isApproved) {
    return next(ApiError.forbidden('حساب مدرس شما هنوز تایید نشده است. لطفاً منتظر تایید مدیر بمانید.'));
  }

  next();
};
