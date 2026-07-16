import mongoose from "mongoose";

const schema = new mongoose.Schema({
  withdrawalId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  bankName: { type: String, required: true },
  accountNumber: { type: String, required: true },
  reference: String,
  status: { type: String, enum: ["Pending", "Completed", "Rejected"], default: "Pending" },
}, { timestamps: true });

export default mongoose.model("Withdrawal", schema);
