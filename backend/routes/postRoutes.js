import express from "express";
import { createPost, deletePost, listPosts } from "../controllers/postController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import { mongoIdParamSchema, postSchema } from "../middleware/schemas.js";

const router = express.Router();
const staffOnly = authorize("employee", "admin");

router.use(protect);
router.get("/", listPosts);
router.post("/", staffOnly, validate(postSchema), createPost);
router.delete("/:id", staffOnly, validate(mongoIdParamSchema, "params"), deletePost);

export default router;
