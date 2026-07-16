import AssistantMessage from "../models/AssistantMessage.js";
import { AppError } from "../errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { streamGemini } from "../services/assistantService.js";
import { env } from "../config/env.js";

export const history = asyncHandler(async (req, res) => {
  const messages = await AssistantMessage.find({ user: req.user._id }).sort({ createdAt: 1 }).limit(100);
  res.json({ success: true, data: messages });
});

export const clearHistory = asyncHandler(async (req, res) => {
  await AssistantMessage.deleteMany({ user: req.user._id });
  res.json({ success: true, message: "Assistant chat cleared" });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const text = String(req.body.text || "").trim();
  if (!text) throw new AppError("Message text is required", 400);
  if (!env.geminiApiKey) throw new AppError("The AI assistant is not configured yet. Please contact support instead.", 503);
  await AssistantMessage.create({ user: req.user._id, sender: "user", text });
  const recent = await AssistantMessage.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(8);

  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  let full = "";
  try {
    for await (const delta of streamGemini(req.user.role, recent.reverse())) {
      full += delta;
      res.write(`data: ${JSON.stringify({ text: delta })}\n\n`);
    }
  } catch (error) {
    res.write(`data: ${JSON.stringify({ error: error.message || "The AI assistant could not respond right now" })}\n\n`);
    return res.end();
  }
  const saved = await AssistantMessage.create({ user: req.user._id, sender: "assistant", text: full || "Sorry, I couldn't come up with an answer to that. Try rephrasing, or use Contact Support." });
  res.write(`data: ${JSON.stringify({ done: true, message: saved })}\n\n`);
  res.end();
});
