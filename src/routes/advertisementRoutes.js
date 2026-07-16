import { Router } from "express";
import { createAd, deleteAd, listAds, updateAd } from "../controllers/advertisementController.js";
import { authenticate, authorize, optionalAuth } from "../middleware/auth.js";
const router = Router(); router.get("/", optionalAuth, listAds); router.post("/", authenticate, authorize("admin"), createAd); router.patch("/:id", authenticate, authorize("admin"), updateAd); router.delete("/:id", authenticate, authorize("admin"), deleteAd); export default router;
