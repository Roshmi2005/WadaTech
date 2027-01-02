import express from "express";
import rateLimit from "express-rate-limit";
import { protect } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import { assistantAskSchema } from "../middleware/schemas.js";

const router = express.Router();
const RAG_URL = process.env.RAG_URL || "http://127.0.0.1:8000";
const RAG_TIMEOUT_MS = 30_000;

const assistantLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      message: "Too many questions. Please wait a minute and try again.",
    }),
});

router.post("/ask", protect, assistantLimit, validate(assistantAskSchema), async (req, res) => {
  const { question, service } = req.body;
  try {
    const upstream = await fetch(`${RAG_URL}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, service }),
      signal: AbortSignal.timeout(RAG_TIMEOUT_MS),
    });

    if (upstream.status === 503) {
      return res.status(503).json({
        success: false,
        message: "The ward assistant is unavailable right now. Please try again later.",
      });
    }

    if (!upstream.ok) {
      return res.status(502).json({
        success: false,
        message: "The ward assistant could not answer. Please try again later.",
      });
    }

    const data = await upstream.json();
    if (typeof data?.answer !== "string") {
      return res.status(502).json({
        success: false,
        message: "The ward assistant could not answer. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Answer ready",
      data: {
        answer: data.answer,
        sources: Array.isArray(data.sources) ? data.sources.filter((s) => typeof s === "string") : [],
      },
    });
  } catch (error) {
    const down = error?.name === "TimeoutError" || error?.name === "AbortError" || error?.cause;
    return res.status(down ? 503 : 502).json({
      success: false,
      message: down
        ? "The ward assistant is unavailable right now. Please try again later."
        : "The ward assistant could not answer. Please try again later.",
    });
  }
});

export default router;
