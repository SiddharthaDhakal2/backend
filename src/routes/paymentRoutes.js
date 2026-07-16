import { Router } from "express";
import { initiate, recheck, verify } from "../controllers/paymentController.js";
import { authenticate, authorize, requireActiveProfile } from "../middleware/auth.js";
const router = Router(); router.use(authenticate, authorize("buyer", "admin"), requireActiveProfile); router.post("/:id/initiate", initiate); router.post("/verify", verify); router.post("/order/:orderId/recheck", recheck); export default router;
