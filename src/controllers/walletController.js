import Payment from "../models/Payment.js";
import WalletTransaction from "../models/WalletTransaction.js";
import Withdrawal from "../models/Withdrawal.js";
import { AppError } from "../errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { positiveNumber, requireFields } from "../dtos/validators.js";
import { makeCode } from "../utils/ids.js";
import { debitWallet } from "../services/walletService.js";

export const wallet = asyncHandler(async (req, res) => {
  const [transactions, withdrawals] = await Promise.all([
    WalletTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50),
    Withdrawal.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20),
  ]);
  res.json({ success: true, data: { balance: req.user.walletBalance, transactions, withdrawals } });
});

export const topup = asyncHandler(async (req, res) => {
  const amount = positiveNumber(req.body.amount, "Amount");
  if (amount <= 0) throw new AppError("Amount must be greater than zero", 400);
  if (!["Khalti", "eSewa"].includes(req.body.method)) throw new AppError("Select a valid top-up method", 400);
  const payment = await Payment.create({ paymentId: makeCode("PAY"), buyer: req.user._id, amount, method: req.body.method, purpose: "TopUp" });
  res.status(201).json({ success: true, data: { payment } });
});

export const withdraw = asyncHandler(async (req, res) => {
  requireFields(req.body, ["bankName", "accountNumber"]);
  const amount = positiveNumber(req.body.amount, "Amount");
  if (amount <= 0) throw new AppError("Amount must be greater than zero", 400);
  const accountNumber = String(req.body.accountNumber).trim();
  if (!/^\d{9,20}$/.test(accountNumber)) throw new AppError("Account number must be 9-20 digits", 400);
  const bankName = String(req.body.bankName).trim();
  const withdrawalId = makeCode("WD");
  if (req.user.role === "admin") {
    // ponytail: admin approves withdrawals themselves, so an admin-initiated withdrawal has no one else to approve it — settle it immediately instead of queuing a request only admin could ever resolve.
    await debitWallet(req.user._id, amount, `Withdraw to ${bankName} - A/C ${accountNumber}`, withdrawalId);
    return res.status(201).json({ success: true, data: { withdrawalId, status: "Completed" } });
  }
  await debitWallet(req.user._id, amount, `Withdrawal request to ${bankName}`, withdrawalId);
  const withdrawal = await Withdrawal.create({ withdrawalId, user: req.user._id, amount, bankName, accountNumber });
  res.status(201).json({ success: true, data: withdrawal });
});
