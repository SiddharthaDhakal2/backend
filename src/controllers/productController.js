import Product from "../models/Product.js";
import { AppError } from "../errors/AppError.js";
import { positiveNumber, requireFields } from "../dtos/validators.js";
import { makeCode } from "../utils/ids.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { toPublicUploadPath } from "../middleware/upload.js";

const canManage = (product, user) => user.role === "admin" || product.farmer.toString() === user._id.toString();
export const listProducts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user?.role === "farmer") {
    if (!req.user.profileCompleted || req.user.status !== "Verified") throw new AppError("Your farmer account must be completed and approved before you can use the application", 403);
    filter.farmer = req.user._id;
  }
  else if (req.user?.role !== "admin") filter.approvalStatus = "Approved";
  if (req.query.status) filter.approvalStatus = req.query.status;
  const products = await Product.find(filter).populate("farmer", "name farmName email").sort({ createdAt: -1 });
  res.json({ success: true, data: products });
});
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ productId: req.params.productId, approvalStatus: "Approved" }).populate("farmer", "name farmName");
  if (!product) throw new AppError("Product not found", 404);
  res.json({ success: true, data: product });
});
export const createProduct = asyncHandler(async (req, res) => {
  requireFields(req.body, ["name", "category", "price", "stock", "unit", "description"]);
  const product = await Product.create({ ...req.body, price: positiveNumber(req.body.price, "Price"), stock: positiveNumber(req.body.stock, "Stock"), productId: makeCode("PRD"), farmer: req.user._id, approvalStatus: "Pending" });
  res.status(201).json({ success: true, data: product });
});
export const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Select an image to upload", 400);
  res.json({ success: true, data: { image: toPublicUploadPath("farmer_product", req.file.filename) } });
});
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id); if (!product || !canManage(product, req.user)) throw new AppError("Product not found", 404);
  const allowed = ["name", "category", "price", "stock", "unit", "image", "description"];
  for (const key of allowed) if (req.body[key] !== undefined) product[key] = req.body[key];
  if (req.user.role === "farmer") { product.approvalStatus = "Pending"; product.reviewNote = "Updated and submitted for admin review."; }
  await product.save(); res.json({ success: true, data: product });
});
export const deleteProduct = asyncHandler(async (req, res) => { const product = await Product.findById(req.params.id); if (!product || !canManage(product, req.user)) throw new AppError("Product not found", 404); if (req.user.role === "farmer" && product.approvalStatus === "Approved") throw new AppError("Approved products cannot be deleted", 400); await product.deleteOne(); res.json({ success: true, message: "Product deleted" }); });
export const approveProduct = asyncHandler(async (req, res) => { if (!["Pending", "Approved", "Rejected"].includes(req.body.status)) throw new AppError("Invalid approval status", 400); const product = await Product.findByIdAndUpdate(req.params.id, { approvalStatus: req.body.status, reviewNote: req.body.reviewNote || `${req.body.status} by admin.` }, { new: true }); if (!product) throw new AppError("Product not found", 404); res.json({ success: true, data: product }); });
