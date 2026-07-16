import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) throw new AppError("Authentication required", 401);
  const payload = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(payload.sub).select("-password");
  if (!user || user.status === "Suspended") throw new AppError("Account is unavailable", 401);
  req.user = user;
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user?.role)) return next(new AppError("You do not have permission for this action", 403));
  next();
};

export const requireActiveProfile = (req, _res, next) => {
  if (req.user?.role === "admin") return next();
  if (!req.user?.profileCompleted) return next(new AppError("Complete your profile before using the application", 403));
  if (req.user.role === "farmer" && req.user.status !== "Verified") return next(new AppError("Your farmer account must be approved by an admin before you can use the application", 403));
  next();
};

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = await User.findById(payload.sub).select("-password");
  } catch {
    req.user = undefined;
  }
  next();
});
