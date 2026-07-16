import mongoose from "mongoose";
const schema = new mongoose.Schema({
  settlementId: { type: String, required: true, unique: true }, farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  period: String, ordersIncluded: Number, grossAmount: Number, commissionAmount: Number, payoutAmount: Number,
  method: { type: String, default: "Bank Transfer" }, reference: String, status: { type: String, enum: ["Pending", "Completed", "Failed"], default: "Pending" }, settlementDate: Date,
}, { timestamps: true });
export default mongoose.model("Settlement", schema);
