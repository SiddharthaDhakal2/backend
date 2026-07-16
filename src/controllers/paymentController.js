import Payment from "../models/Payment.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { initiateEsewa, initiateKhalti, recheckPayment, verifyEsewa, verifyKhalti } from "../services/paymentService.js";

export const initiate = asyncHandler(async (req, res) => { const payment = await Payment.findById(req.params.id); const data = payment?.method === "eSewa" ? await initiateEsewa(payment, req.user) : await initiateKhalti(payment, req.user); res.json({ success: true, data }); });
export const verify = asyncHandler(async (req, res) => { const payment = req.body.provider === "eSewa" ? await verifyEsewa(req.body.data, req.user) : await verifyKhalti(req.body.pidx, req.user); res.json({ success: true, data: payment }); });
export const recheck = asyncHandler(async (req, res) => { const payment = await recheckPayment(req.params.orderId, req.user); res.json({ success: true, data: payment }); });
