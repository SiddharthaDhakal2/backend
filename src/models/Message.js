import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, trim: true },
  readAt: { type: Date, default: null },
}, { timestamps: true });
messageSchema.index({ buyer: 1, farmer: 1, createdAt: 1 });

export default mongoose.model("Message", messageSchema);
