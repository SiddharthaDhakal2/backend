import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import User from "../models/User.js";
import { normalizeEmail, requireFields } from "../dtos/validators.js";
import { publicUser } from "../utils/serializers.js";

function tokenFor(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export async function registerUser(input) {
  requireFields(input, ["name", "email", "password", "role"]);
  if (!["buyer", "farmer"].includes(input.role)) throw new AppError("Role must be buyer or farmer", 400);
  if (String(input.password).length < 6) throw new AppError("Password must be at least 6 characters", 400);
  const email = normalizeEmail(input.email);
  if (await User.exists({ email })) throw new AppError("An account with this email already exists", 409);
  const user = await User.create({ name: String(input.name).trim(), email, password: await bcrypt.hash(input.password, env.saltRounds), role: input.role });
  return { token: tokenFor(user), user: publicUser(user) };
}

export async function loginUser(input) {
  requireFields(input, ["email", "password"]);
  const email = normalizeEmail(input.email);
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(input.password, user.password))) throw new AppError("Invalid email or password", 401);
  if (user.status === "Suspended") throw new AppError("This account has been suspended", 403);
  return { token: tokenFor(user), user: publicUser(user) };
}

export async function ensureAdmin() {
  const isProduction = process.env.NODE_ENV === "production";
  const email = (process.env.ADMIN_EMAIL || (!isProduction ? "admin@agribridge.com" : ""))?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (!isProduction ? "Admin@123" : "");
  if (!email || !password || await User.exists({ email })) return;
  await User.create({ name: process.env.ADMIN_NAME || "Admin User", email, password: await bcrypt.hash(password, env.saltRounds), role: "admin", status: "Verified" });
  console.log(`Admin account created for ${email}`);
}
