import { AppError } from "../errors/AppError.js";
import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";

export async function creditWallet(userId, amount, reason, reference) {
  const user = await User.findByIdAndUpdate(userId, { $inc: { walletBalance: amount } }, { new: true });
  if (!user) throw new AppError("User not found", 404);
  await WalletTransaction.create({ user: userId, type: "credit", amount, balanceAfter: user.walletBalance, reason, reference });
  return user.walletBalance;
}

export async function debitWallet(userId, amount, reason, reference) {
  const user = await User.findOneAndUpdate({ _id: userId, walletBalance: { $gte: amount } }, { $inc: { walletBalance: -amount } }, { new: true });
  if (!user) throw new AppError("Insufficient wallet balance", 409);
  await WalletTransaction.create({ user: userId, type: "debit", amount, balanceAfter: user.walletBalance, reason, reference });
  return user.walletBalance;
}

// ponytail: single-admin platform, so "the platform's wallet" is just whichever user has role admin.
export async function creditAdminWallet(amount, reason, reference) {
  const admin = await User.findOne({ role: "admin" });
  if (!admin) return;
  await creditWallet(admin._id, amount, reason, reference);
}

export async function debitAdminWallet(amount, reason, reference) {
  const admin = await User.findOne({ role: "admin" });
  if (!admin) return;
  await debitWallet(admin._id, amount, reason, reference);
}
