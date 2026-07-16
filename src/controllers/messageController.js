import User from "../models/User.js";
import Message from "../models/Message.js";
import { AppError } from "../errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const resolvePair = async (user, otherUserId) => {
  const wantRole = user.role === "buyer" ? "farmer" : "buyer";
  const other = await User.findById(otherUserId).select("name farmName role");
  if (!other || other.role !== wantRole) throw new AppError(`${wantRole === "farmer" ? "Farmer" : "Buyer"} not found`, 404);
  return user.role === "buyer" ? { buyer: user._id, farmer: other._id } : { buyer: other._id, farmer: user._id };
};

export const listConversations = asyncHandler(async (req, res) => {
  const isBuyer = req.user.role === "buyer";
  const meKey = isBuyer ? "buyer" : "farmer";
  const partnerKey = isBuyer ? "farmer" : "buyer";
  const messages = await Message.find({ [meKey]: req.user._id }).sort({ createdAt: -1 }).populate(partnerKey, "name farmName profileImage");
  const conversations = new Map();
  for (const msg of messages) {
    const partner = msg[partnerKey];
    if (!partner) continue;
    const id = String(partner._id);
    if (!conversations.has(id)) conversations.set(id, { userId: id, name: partner.farmName || partner.name, profileImage: partner.profileImage || "", lastMessage: msg.text, lastMessageAt: msg.createdAt, unread: 0 });
    if (!msg.readAt && String(msg.sender) !== String(req.user._id)) conversations.get(id).unread += 1;
  }
  res.json({ success: true, data: [...conversations.values()] });
});

export const getThread = asyncHandler(async (req, res) => {
  const pair = await resolvePair(req.user, req.params.otherUserId);
  const messages = await Message.find(pair).sort({ createdAt: 1 });
  await Message.updateMany({ ...pair, sender: { $ne: req.user._id }, readAt: null }, { readAt: new Date() });
  res.json({ success: true, data: messages });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const text = String(req.body.text || "").trim();
  if (!text) throw new AppError("Message text is required", 400);
  const pair = await resolvePair(req.user, req.params.otherUserId);
  const message = await Message.create({ ...pair, sender: req.user._id, text });
  res.status(201).json({ success: true, data: message });
});
