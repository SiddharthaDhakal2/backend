import { Router } from "express";
import { getThread, listConversations, sendMessage } from "../controllers/messageController.js";
import { authenticate, authorize, requireActiveProfile } from "../middleware/auth.js";
const router = Router();
router.use(authenticate, authorize("buyer", "farmer"), requireActiveProfile);
router.get("/", listConversations);
router.get("/:otherUserId", getThread);
router.post("/:otherUserId", sendMessage);
export default router;
