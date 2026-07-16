import Advertisement from "../models/Advertisement.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Product from "../models/Product.js";
import Settlement from "../models/Settlement.js";
import User from "../models/User.js";
import Withdrawal from "../models/Withdrawal.js";
import { AppError } from "../errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { publicUser } from "../utils/serializers.js";
import { positiveNumber } from "../dtos/validators.js";
import { makeCode } from "../utils/ids.js";
import { creditWallet } from "../services/walletService.js";

export const dashboard = asyncHandler(async (_req, res) => {
  const [revenue, totalOrders, totalProducts, pendingApprovals, totalFarmers, totalBuyers, recentOrders, pendingProducts, monthly] = await Promise.all([
    Payment.aggregate([{ $match: { status: "Success" } }, { $group: { _id: null, value: { $sum: "$amount" } } }]),
    Order.countDocuments(), Product.countDocuments({ approvalStatus: "Approved" }), Product.countDocuments({ approvalStatus: "Pending" }),
    User.countDocuments({ role: "farmer" }), User.countDocuments({ role: "buyer" }),
    Order.find().populate("buyer", "name").sort({ createdAt: -1 }).limit(5),
    Product.find({ approvalStatus: "Pending" }).populate("farmer", "name farmName").sort({ createdAt: -1 }).limit(3),
    Order.aggregate([{ $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, count: { $sum: 1 } } }, { $sort: { "_id.year": 1, "_id.month": 1 } }, { $limit: 12 }]),
  ]);
  res.json({ success: true, data: { metrics: { revenue: revenue[0]?.value || 0, totalOrders, totalProducts, pendingApprovals, totalFarmers, totalBuyers }, recentOrders, pendingProducts, monthly } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : { role: { $ne: "admin" } };
  const users = await User.find(filter).sort({ createdAt: -1 });
  const data = await Promise.all(users.map(async (user) => {
    const orders = user.role === "buyer" ? await Order.find({ buyer: user._id }).sort({ createdAt: -1 }) : [];
    const products = user.role === "farmer" ? await Product.find({ farmer: user._id }).sort({ createdAt: -1 }) : [];
    const revenue = user.role === "farmer" ? await Order.aggregate([{ $unwind: "$items" }, { $match: { "items.farmer": user._id, paymentStatus: "Success" } }, { $group: { _id: null, value: { $sum: "$items.subtotal" } } }]) : [];
    return { ...publicUser(user), orders, products, totalRevenue: revenue[0]?.value || 0 };
  }));
  res.json({ success: true, data });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  if (!["Unverified", "Verified", "Suspended"].includes(req.body.status)) throw new AppError("Invalid account status", 400);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  if (req.body.status === "Verified" && user.role === "farmer" && !user.profileCompleted) throw new AppError("The farmer must complete their profile before approval", 400);
  user.status = req.body.status;
  await user.save();
  res.json({ success: true, data: publicUser(user) });
});

export const paymentReport = asyncHandler(async (_req, res) => {
  const payments = await Payment.find().populate("buyer", "name email").populate("order", "orderNumber").sort({ createdAt: -1 });
  const summary = payments.reduce((result, item) => { if (item.status === "Success") { result.total += item.amount; result[item.method] = (result[item.method] || 0) + item.amount; const today = new Date(); if (item.createdAt.toDateString() === today.toDateString()) result.today += item.amount; } return result; }, { total: 0, today: 0, Khalti: 0, eSewa: 0, Wallet: 0, "Cash on Delivery": 0 });
  res.json({ success: true, data: { payments, summary } });
});

export const listSettlements = asyncHandler(async (req, res) => { const filter = req.user.role === "farmer" ? { farmer: req.user._id } : {}; const rows = await Settlement.find(filter).populate("farmer", "name farmName").sort({ createdAt: -1 }); res.json({ success: true, data: rows }); });

const COMMISSION_RATE = 0.1;

export const settleFarmer = asyncHandler(async (req, res) => {
  const amount = positiveNumber(req.body.amount, "Amount");
  if (amount <= 0) throw new AppError("Amount must be greater than zero", 400);
  const farmer = await User.findOne({ _id: req.params.id, role: "farmer" });
  if (!farmer) throw new AppError("Farmer not found", 404);
  const grossAmount = amount / (1 - COMMISSION_RATE);
  const commissionAmount = grossAmount - amount;
  const settlement = await Settlement.create({ settlementId: makeCode("SET"), farmer: farmer._id, period: req.body.period || new Date().toISOString().slice(0, 7), grossAmount, commissionAmount, payoutAmount: amount, method: "Wallet", status: "Completed", settlementDate: new Date() });
  await creditWallet(farmer._id, amount, "Admin settlement", settlement.settlementId);
  res.status(201).json({ success: true, data: settlement });
});

export const walletSummary = asyncHandler(async (_req, res) => {
  const rows = await User.aggregate([{ $group: { _id: "$role", total: { $sum: "$walletBalance" } } }]);
  const byRole = rows.reduce((result, row) => { result[row._id] = row.total; return result; }, { buyer: 0, farmer: 0 });
  res.json({ success: true, data: { total: byRole.buyer + byRole.farmer, byRole } });
});

export const listWithdrawals = asyncHandler(async (_req, res) => { const rows = await Withdrawal.find().populate("user", "name email role walletBalance").sort({ createdAt: -1 }); res.json({ success: true, data: rows }); });

export const resolveWithdrawal = asyncHandler(async (req, res) => {
  if (!["Completed", "Rejected"].includes(req.body.status)) throw new AppError("Invalid withdrawal status", 400);
  const withdrawal = await Withdrawal.findById(req.params.id);
  if (!withdrawal) throw new AppError("Withdrawal request not found", 404);
  if (withdrawal.status !== "Pending") throw new AppError("This withdrawal has already been resolved", 409);
  if (req.body.status === "Rejected") await creditWallet(withdrawal.user, withdrawal.amount, "Withdrawal rejected", withdrawal.withdrawalId);
  withdrawal.status = req.body.status;
  withdrawal.reference = req.body.reference || withdrawal.reference;
  await withdrawal.save();
  res.json({ success: true, data: withdrawal });
});

export const platformProducts = asyncHandler(async (_req, res) => { const rows = await Product.find({ approvalStatus: "Approved" }).populate("farmer", "name farmName").sort({ createdAt: -1 }); res.json({ success: true, data: rows }); });

export const advertisementStats = asyncHandler(async (_req, res) => { const rows = await Advertisement.find().sort({ createdAt: -1 }); res.json({ success: true, data: rows }); });
