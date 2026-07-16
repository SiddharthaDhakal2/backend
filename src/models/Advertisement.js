import mongoose from "mongoose";
const schema = new mongoose.Schema({
  adId: { type: String, required: true, unique: true }, title: { type: String, required: true },
  target: { type: String, enum: ["Landing Page", "Farmer", "Buyer", "Landing Page and Buyer", "Landing Page and Farmer", "Buyer and Farmer", "Landing Page, Buyer and Farmer"], required: true }, startDate: { type: Date, required: true }, endDate: { type: Date, required: true },
  budget: { type: Number, min: 0, default: 0 }, status: { type: String, enum: ["Live", "Pause"], default: "Live" }, image: String, description: String,
  advertiserName: String, advertiserContact: String, link: String, paymentStatus: { type: String, enum: ["Paid", "Pending", "Refunded"], default: "Pending" },
}, { timestamps: true });
export default mongoose.model("Advertisement", schema);
