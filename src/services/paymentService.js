import crypto from "crypto";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import { creditWallet } from "./walletService.js";

const sign = (message) => crypto.createHmac("sha256", env.esewaSecret).update(message).digest("base64");

function assertPayment(payment, user, method) {
  if (!payment || payment.buyer.toString() !== user._id.toString()) throw new AppError("Payment not found", 404);
  if (payment.method !== method) throw new AppError(`This order does not use ${method}`, 409);
  if (payment.status === "Success") throw new AppError("Payment is already completed", 409);
}

export async function initiateEsewa(payment, user) {
  assertPayment(payment, user, "eSewa");
  const transactionUuid = payment.paymentId.replace(/[^A-Za-z0-9-]/g, "-");
  const totalAmount = payment.amount.toFixed(2);
  const productCode = env.esewaProductCode;
  const signature = sign(`total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`);
  const baseUrl = user.role === "admin" ? env.adminUrl : env.clientUrl;
  const returnPath = payment.purpose === "TopUp" ? (user.role === "admin" ? "/wallet" : "/buyer/wallet") : "/buyer/payment";
  // ponytail: eSewa's sandbox appends "?data=..." to success_url without checking for an existing "?", so success_url must carry no query string of its own.
  return { paymentUrl: env.esewaFormUrl, fields: { amount: totalAmount, tax_amount: "0", total_amount: totalAmount, transaction_uuid: transactionUuid, product_code: productCode, product_service_charge: "0", product_delivery_charge: "0", success_url: `${baseUrl}${returnPath}`, failure_url: `${baseUrl}${returnPath}?failed=esewa`, signed_field_names: "total_amount,transaction_uuid,product_code", signature } };
}

async function checkEsewaStatus(payment) {
  const url = new URL(env.esewaStatusUrl);
  url.searchParams.set("product_code", env.esewaProductCode);
  url.searchParams.set("total_amount", payment.amount.toFixed(2));
  url.searchParams.set("transaction_uuid", payment.paymentId);
  const response = await fetch(url);
  const status = await response.json();
  if (!response.ok || status.status !== "COMPLETE" || Number(status.total_amount) !== payment.amount) throw new AppError("eSewa payment has not been confirmed", 409, status);
  return completePayment(payment, status.ref_id, status);
}

export async function verifyEsewa(encodedData, user) {
  let data;
  try { data = JSON.parse(Buffer.from(encodedData, "base64").toString("utf8")); } catch { throw new AppError("Invalid eSewa response", 400); }
  const payment = await Payment.findOne({ paymentId: data.transaction_uuid });
  assertPayment(payment, user, "eSewa");
  const fields = String(data.signed_field_names || "").split(",");
  const message = fields.map((field) => `${field}=${data[field]}`).join(",");
  const expectedSignature = Buffer.from(sign(message)); const receivedSignature = Buffer.from(String(data.signature || ""));
  if (expectedSignature.length !== receivedSignature.length || !crypto.timingSafeEqual(expectedSignature, receivedSignature)) throw new AppError("Invalid eSewa response signature", 400);
  return checkEsewaStatus(payment);
}

export async function initiateKhalti(payment, user) {
  assertPayment(payment, user, "Khalti");
  if (!env.khaltiSecret) throw new AppError("Khalti is not configured", 503);
  const order = payment.order ? await Order.findById(payment.order) : null;
  const baseUrl = user.role === "admin" ? env.adminUrl : env.clientUrl;
  const returnPath = payment.purpose === "TopUp" ? (user.role === "admin" ? "/wallet" : "/buyer/wallet") : "/buyer/payment";
  const response = await fetch(`${env.khaltiBaseUrl}/epayment/initiate/`, { method: "POST", headers: { Authorization: `Key ${env.khaltiSecret}`, "Content-Type": "application/json" }, body: JSON.stringify({ return_url: `${baseUrl}${returnPath}`, website_url: baseUrl, amount: Math.round(payment.amount * 100), purchase_order_id: payment.paymentId, purchase_order_name: order ? order.orderNumber : payment.paymentId, customer_info: { name: user.name, email: user.email, phone: user.phone || "9800000000" } }) });
  const data = await response.json();
  if (!response.ok) throw new AppError(data.detail || "Khalti could not initiate payment", 502, data);
  payment.providerReference = data.pidx; payment.providerPayload = data; await payment.save();
  return data;
}

async function checkKhaltiStatus(payment) {
  const response = await fetch(`${env.khaltiBaseUrl}/epayment/lookup/`, { method: "POST", headers: { Authorization: `Key ${env.khaltiSecret}`, "Content-Type": "application/json" }, body: JSON.stringify({ pidx: payment.providerReference }) });
  const data = await response.json();
  if (!response.ok || data.status !== "Completed" || Number(data.total_amount) !== Math.round(payment.amount * 100)) throw new AppError("Khalti payment has not been confirmed", 409, data);
  return completePayment(payment, data.transaction_id, data);
}

export async function verifyKhalti(pidx, user) {
  const payment = await Payment.findOne({ providerReference: pidx });
  assertPayment(payment, user, "Khalti");
  return checkKhaltiStatus(payment);
}

async function completePayment(payment, reference, payload) {
  payment.status = "Success"; payment.providerReference = reference; payment.providerPayload = payload; await payment.save();
  if (payment.purpose === "TopUp") await creditWallet(payment.buyer, payment.amount, `Wallet top-up via ${payment.method}`, payment.paymentId);
  else await Order.findByIdAndUpdate(payment.order, { paymentStatus: "Success", status: "Processing" });
  return payment;
}

export async function recheckPayment(orderId, user) {
  const payment = await Payment.findOne({ order: orderId });
  if (!payment || payment.buyer.toString() !== user._id.toString()) throw new AppError("Payment not found", 404);
  if (payment.status === "Success") return payment;
  if (payment.method === "eSewa") return checkEsewaStatus(payment);
  if (payment.method === "Khalti") return checkKhaltiStatus(payment);
  throw new AppError(`${payment.method} payments cannot be rechecked`, 409);
}
