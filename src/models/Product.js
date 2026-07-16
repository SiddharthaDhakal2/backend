import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, enum: ["Vegetables", "Fruits", "Grains", "Other"], required: true },
  price: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true, trim: true, default: "kg" },
  stock: { type: Number, required: true, min: 0 },
  image: { type: String, default: "/category-vegetables.png" },
  description: { type: String, required: true, trim: true },
  approvalStatus: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
  reviewNote: { type: String, default: "Submitted for admin review." },
}, { timestamps: true, toJSON: { virtuals: true } });

productSchema.virtual("availability").get(function () { return this.stock <= 0 ? "Out of Stock" : this.stock <= 19 ? "Low Stock" : "In Stock"; });
export default mongoose.model("Product", productSchema);
