import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { publicUser } from "../utils/serializers.js";
import { toPublicUploadPath } from "../middleware/upload.js";

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ["phone", "address", "location", "farmName", "farmSize", "farmType", "province", "district", "municipality", "ward", "preferences"];
  const data = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  const user = await User.findById(req.user._id);
  Object.assign(user, data);
  if (data.phone !== undefined && !/^\d{10}$/.test(user.phone)) throw new AppError("Phone number must contain exactly 10 digits", 400);

  if (!user.profileCompleted && ["buyer", "farmer"].includes(user.role)) {
    const required = user.role === "buyer"
      ? ["phone", "address"]
      : ["phone", "farmName", "farmSize", "farmType", "province", "district", "municipality", "ward", "address"];
    const missing = required.filter((field) => !String(user[field] || "").trim());
    if (missing.length) throw new AppError(`Complete all required profile fields: ${missing.join(", ")}`, 400);
    user.profileCompleted = true;
    user.profileCompletedAt = new Date();
  }

  await user.save();
  res.json({ success: true, data: publicUser(user) });
});

export const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Select an image to upload", 400);
  const folder = req.user.role === "buyer" ? "buyer_profile" : "farmer_profile";
  const user = await User.findById(req.user._id);
  user.profileImage = toPublicUploadPath(folder, req.file.filename);
  await user.save();
  res.json({ success: true, data: { image: user.profileImage, user: publicUser(user) } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+password");
  if (!await bcrypt.compare(req.body.currentPassword || "", user.password)) throw new AppError("Current password is incorrect", 400);
  if (String(req.body.newPassword || "").length < 6) throw new AppError("New password must be at least 6 characters", 400);
  user.password = await bcrypt.hash(req.body.newPassword, env.saltRounds); await user.save();
  res.json({ success: true, message: "Password updated" });
});
