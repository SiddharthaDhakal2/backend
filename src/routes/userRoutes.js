import { Router } from "express";
import { changePassword, updateMe, uploadProfileImage } from "../controllers/userController.js";
import { authenticate } from "../middleware/auth.js";
import { createImageUpload } from "../middleware/upload.js";

const router = Router();
const buyerProfileUpload = createImageUpload("buyer_profile").single("image");
const farmerProfileUpload = createImageUpload("farmer_profile").single("image");

router.use(authenticate);
router.patch("/me", updateMe);
router.patch("/me/password", changePassword);
router.post("/me/profile-image", (req, res, next) => {
	const uploader = req.user?.role === "buyer" ? buyerProfileUpload : farmerProfileUpload;
	uploader(req, res, next);
}, uploadProfileImage);

export default router;
