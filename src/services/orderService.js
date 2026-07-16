import { AppError } from "../errors/AppError.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Product from "../models/Product.js";
import { makeCode } from "../utils/ids.js";
import { creditAdminWallet, creditWallet, debitAdminWallet, debitWallet } from "./walletService.js";

export async function createOrder(buyer, input) {
  if (!Array.isArray(input.items) || !input.items.length) throw new AppError("Your cart is empty", 400);
  const ids = [...new Set(input.items.map((item) => item.productId))];
  const products = await Product.find({ productId: { $in: ids }, approvalStatus: "Approved" });
  if (products.length !== ids.length) throw new AppError("One or more products are unavailable", 409);
  const byId = new Map(products.map((product) => [product.productId, product]));
  const reserved = [];
  const items = [];
  try {
    for (const request of input.items) {
      const quantity = Math.floor(Number(request.quantity));
      if (!Number.isFinite(quantity) || quantity < 1) throw new AppError("Product quantity must be at least 1", 400);
      const product = byId.get(request.productId);
      const updated = await Product.findOneAndUpdate({ _id: product._id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { new: true });
      if (!updated) throw new AppError(`${product.name} does not have enough stock`, 409);
      reserved.push({ id: product._id, quantity });
      items.push({ product: product._id, farmer: product.farmer, name: product.name, image: product.image, quantity, unit: product.unit, unitPrice: product.price, subtotal: product.price * quantity });
    }
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const deliveryFee = Number(process.env.DELIVERY_FEE || 120);
    const method = input.paymentMethod;
    if (!["Cash on Delivery", "Khalti", "eSewa", "Wallet"].includes(method)) throw new AppError("Select a valid payment method", 400);
    const total = subtotal + deliveryFee;
    const orderNumber = makeCode("ORD");
    if (method === "Wallet") {
      await debitWallet(buyer._id, total, "Order payment", orderNumber);
      await creditAdminWallet(total, `Order payment from ${buyer.name}`, orderNumber);
    }
    const order = await Order.create({
      orderNumber, buyer: buyer._id, items,
      delivery: { name: input.delivery?.name || buyer.name, email: buyer.email, phone: input.delivery?.phone || buyer.phone, address: input.delivery?.deliveryAddress || input.delivery?.address || buyer.address },
      subtotal, deliveryFee, total, paymentMethod: method,
      ...(method === "Wallet" ? { status: "Processing", paymentStatus: "Success" } : {}),
    });
    const payment = await Payment.create({ paymentId: makeCode("PAY"), order: order._id, buyer: buyer._id, amount: order.total, method, ...(method === "Wallet" ? { status: "Success" } : {}) });
    return { order, payment };
  } catch (error) {
    if (reserved.length) await Promise.all(reserved.map((item) => Product.findByIdAndUpdate(item.id, { $inc: { stock: item.quantity } })));
    throw error;
  }
}

export async function cancelOrder(order, user) {
  if (order.status === "Cancelled") return order;
  if (order.status === "Delivered") throw new AppError("A delivered order cannot be cancelled", 409);
  if (user.role === "buyer" && order.buyer.toString() !== user._id.toString()) throw new AppError("Order not found", 404);
  await Promise.all(order.items.map((item) => Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })));
  if (order.paymentStatus === "Success") {
    // ponytail: no payout API exists for Khalti/eSewa (see paymentService.js), so every already-paid method is refunded to the buyer's wallet, not back through the gateway.
    await creditWallet(order.buyer, order.total, "Order cancelled", order.orderNumber);
    if (order.paymentMethod === "Wallet") await debitAdminWallet(order.total, "Order cancelled - refund", order.orderNumber);
    order.paymentStatus = "Refunded";
    await Payment.updateOne({ order: order._id }, { status: "Refunded" });
  } else if (order.paymentStatus === "Pending") {
    order.paymentStatus = "Failed";
    await Payment.updateOne({ order: order._id, status: "Pending" }, { status: "Failed" });
  }
  order.status = "Cancelled";
  return order.save();
}
