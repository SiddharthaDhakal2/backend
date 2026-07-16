import Advertisement from "../models/Advertisement.js";
import { AppError } from "../errors/AppError.js";
import { makeCode } from "../utils/ids.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// ponytail: audiences are combo strings ("Buyer and Farmer") rather than an array field, so match by group instead of exact equality.
const AUDIENCE_TARGETS = {
  Farmer: ["Farmer", "Landing Page and Farmer", "Buyer and Farmer", "Landing Page, Buyer and Farmer"],
  Buyer: ["Buyer", "Landing Page and Buyer", "Buyer and Farmer", "Landing Page, Buyer and Farmer"],
  Landing: ["Landing Page", "Landing Page and Buyer", "Landing Page and Farmer", "Landing Page, Buyer and Farmer"],
};
export const listAds = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.target) filter.target = { $in: AUDIENCE_TARGETS[req.query.target] || [req.query.target] };
  if (!req.user || req.user.role !== "admin") { const now = new Date(); filter.status = "Live"; filter.startDate = { $lte: now }; filter.endDate = { $gte: now }; }
  res.json({ success: true, data: await Advertisement.find(filter).sort({ createdAt: -1 }) });
});
export const createAd = asyncHandler(async (req, res) => { const ad = await Advertisement.create({ ...req.body, adId: makeCode("AD") }); res.status(201).json({ success: true, data: ad }); });
export const updateAd = asyncHandler(async (req, res) => { const ad = await Advertisement.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }); if (!ad) throw new AppError("Advertisement not found", 404); res.json({ success: true, data: ad }); });
export const deleteAd = asyncHandler(async (req, res) => { const ad = await Advertisement.findByIdAndDelete(req.params.id); if (!ad) throw new AppError("Advertisement not found", 404); res.json({ success: true, message: "Advertisement deleted" }); });
