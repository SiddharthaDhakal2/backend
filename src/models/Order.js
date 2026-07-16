import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: String, image: String, quantity: Number, unit: String, unitPrice: Number, subtotal: Number,
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: { type: [itemSchema], validate: [(items) => items.length > 0, "Order must contain at least one item"] },
  delivery: { name: String, email: String, phone: String, address: String },
  subtotal: Number,
  deliveryFee: { type: Number, default: 120 },
  total: Number,
  status: { type: String, enum: ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"], default: "Pending" },
  paymentMethod: { type: String, enum: ["Cash on Delivery", "Khalti", "eSewa", "Wallet"], required: true },
  paymentStatus: { type: String, enum: ["Pending", "Success", "Failed", "Refunded"], default: "Pending" },
}, { timestamps: true });
export default mongoose.model("Order", orderSchema);
