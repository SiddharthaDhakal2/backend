import { Router } from "express";
import { clearHistory, history, sendMessage } from "../controllers/assistantController.js";
import { authenticate, authorize, requireActiveProfile } from "../middleware/auth.js";
const router = Router();
router.use(authenticate, authorize("buyer", "farmer"), requireActiveProfile);
router.get("/", history);
router.post("/", sendMessage);
router.delete("/", clearHistory);
export default router;
