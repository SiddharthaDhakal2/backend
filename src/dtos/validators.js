import { AppError } from "../errors/AppError.js";

export function requireFields(body, fields) {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || String(body[field]).trim() === "");
  if (missing.length) throw new AppError(`Required fields: ${missing.join(", ")}`, 400);
}

export function normalizeEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new AppError("Enter a valid email address", 400);
  return email;
}

export function positiveNumber(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new AppError(`${field} must be a positive number`, 400);
  return number;
}
