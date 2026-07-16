import Order from "../models/Order.js";
import { AppError } from "../errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { cancelOrder, createOrder } from "../services/orderService.js";
import { formatOrder } from "../utils/serializers.js";
import Payment from "../models/Payment.js";

export const placeOrder = asyncHandler(async (req, res) => { const result = await createOrder(req.user, req.body); res.status(201).json({ success: true, data: { order: formatOrder(result.order), payment: result.payment } }); });
export const listOrders = asyncHandler(async (req, res) => {
  const filter = req.user.role === "buyer" ? { buyer: req.user._id } : req.user.role === "farmer" ? { "items.farmer": req.user._id } : {};
  const orders = await Order.find(filter).populate("buyer", "name email phone address").sort({ createdAt: -1 });
  const data = orders.map((order) => { const json = formatOrder(order); if (req.user.role === "farmer") { json.items = json.items.filter((item) => item.farmer.toString() === req.user._id.toString()); json.total = json.items.reduce((sum, item) => sum + item.subtotal, 0); } return json; });
  res.json({ success: true, data });
});
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id); if (!order) throw new AppError("Order not found", 404);
  if (req.user.role === "buyer" && req.body.status !== "Cancelled") throw new AppError("Buyers can only cancel an order", 403);
  if (req.body.status === "Cancelled") await cancelOrder(order, req.user); else { if (!["Pending", "Processing", "Shipped", "Delivered"].includes(req.body.status)) throw new AppError("Invalid order status", 400); order.status = req.body.status; if (order.status === "Delivered" && order.paymentMethod === "Cash on Delivery") { order.paymentStatus = "Success"; await Payment.updateOne({ order: order._id }, { status: "Success" }); } await order.save(); }
  res.json({ success: true, data: formatOrder(order) });
});
