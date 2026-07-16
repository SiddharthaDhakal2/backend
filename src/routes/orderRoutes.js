import { Router } from "express";
import { listOrders, placeOrder, updateOrderStatus } from "../controllers/orderController.js";
import { authenticate, authorize, requireActiveProfile } from "../middleware/auth.js";
const router = Router(); router.use(authenticate, requireActiveProfile); router.get("/", listOrders); router.post("/", authorize("buyer"), placeOrder); router.patch("/:id/status", authorize("admin", "buyer"), updateOrderStatus); export default router;
