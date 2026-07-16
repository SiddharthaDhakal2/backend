import User from "../models/User.js";
import SupportMessage from "../models/SupportMessage.js";
import { AppError } from "../errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listThreads = asyncHandler(async (_req, res) => {
  const messages = await SupportMessage.find().sort({ createdAt: -1 }).populate("user", "name farmName email role profileImage");
  const threads = new Map();
  for (const message of messages) {
    if (!message.user) continue;
    const id = String(message.user._id);
    if (!threads.has(id)) threads.set(id, { userId: id, name: message.user.farmName || message.user.name, email: message.user.email, role: message.user.role, profileImage: message.user.profileImage || "", lastMessage: message.text, lastMessageAt: message.createdAt, unread: 0 });
    if (!message.readAt && message.sender === "user") threads.get(id).unread += 1;
  }
  res.json({ success: true, data: [...threads.values()] });
});

export const adminThread = asyncHandler(async (req, res) => {
  const messages = await SupportMessage.find({ user: req.params.userId }).sort({ createdAt: 1 });
  await SupportMessage.updateMany({ user: req.params.userId, sender: "user", readAt: null }, { readAt: new Date() });
  res.json({ success: true, data: messages });
});

export const adminReply = asyncHandler(async (req, res) => {
  const text = String(req.body.text || "").trim();
  if (!text) throw new AppError("Message text is required", 400);
  const user = await User.findById(req.params.userId);
  if (!user) throw new AppError("User not found", 404);
  const message = await SupportMessage.create({ user: user._id, sender: "admin", text });
  res.status(201).json({ success: true, data: message });
});

export const myThread = asyncHandler(async (req, res) => {
  const messages = await SupportMessage.find({ user: req.user._id }).sort({ createdAt: 1 });
  await SupportMessage.updateMany({ user: req.user._id, sender: "admin", readAt: null }, { readAt: new Date() });
  res.json({ success: true, data: messages });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const text = String(req.body.text || "").trim();
  if (!text) throw new AppError("Message text is required", 400);
  const message = await SupportMessage.create({ user: req.user._id, sender: "user", text });
  res.status(201).json({ success: true, data: message });
});
