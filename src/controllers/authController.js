import { asyncHandler } from "../utils/asyncHandler.js";
import { loginUser, registerUser } from "../services/authService.js";
import { publicUser } from "../utils/serializers.js";

export const register = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await registerUser(req.body) }));
export const login = asyncHandler(async (req, res) => res.json({ success: true, data: await loginUser(req.body) }));
export const me = asyncHandler(async (req, res) => res.json({ success: true, data: publicUser(req.user) }));
