import { Router } from "express";
import { topup, wallet, withdraw } from "../controllers/walletController.js";
import { authenticate, authorize, requireActiveProfile } from "../middleware/auth.js";
const router = Router(); router.use(authenticate, requireActiveProfile); router.get("/", wallet); router.post("/topup", authorize("buyer", "admin"), topup); router.post("/withdraw", withdraw); export default router;
