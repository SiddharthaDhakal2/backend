import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "farmer", "buyer"], required: true },
  phone: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  location: { type: String, trim: true, default: "" },
  farmName: { type: String, trim: true, default: "" },
  farmSize: { type: String, trim: true, default: "" },
  farmType: { type: String, trim: true, default: "" },
  province: { type: String, trim: true, default: "" },
  district: { type: String, trim: true, default: "" },
  municipality: { type: String, trim: true, default: "" },
  ward: { type: String, trim: true, default: "" },
  profileImage: { type: String, trim: true, default: "" },
  profileCompleted: { type: Boolean, default: false },
  profileCompletedAt: { type: Date, default: null },
  status: { type: String, enum: ["Unverified", "Verified", "Suspended"], default: function () { return this.role === "farmer" ? "Unverified" : "Verified"; } },
  preferences: { notifications: { type: Boolean, default: true }, mode: { type: String, enum: ["light", "dark"], default: "light" } },
  walletBalance: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
