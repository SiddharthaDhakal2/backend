import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  paymentId: { type: String, required: true, unique: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  purpose: { type: String, enum: ["Order", "TopUp"], default: "Order" },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  method: { type: String, enum: ["Cash on Delivery", "Khalti", "eSewa", "Wallet"], required: true },
  status: { type: String, enum: ["Pending", "Success", "Failed", "Refunded"], default: "Pending" },
  providerReference: String,
  providerPayload: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
export default mongoose.model("Payment", paymentSchema);
