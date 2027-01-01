import Post, { POST_TYPES } from "../models/Post.js";

const serverError = (res, error, action) => {
  console.error(`Post ${action} error:`, error);
  return res.status(500).json({ success: false, message: `Server error while ${action} posts` });
};

/** GET /api/posts — every published notice and event, newest first. */
export const listPosts = async (req, res) => {
  try {
    const filter = POST_TYPES.includes(req.query.type) ? { type: req.query.type } : {};
    const posts = await Post.find(filter)
      .select("type title date description createdAt")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: posts.length, data: { posts } });
  } catch (error) {
    return serverError(res, error, "fetching");
  }
};

export const createPost = async (req, res) => {
  try {
    const { type, title, date, description } = req.body;
    const post = await Post.create({ type, title, date, description, createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Post published", data: { post } });
  } catch (error) {
    return serverError(res, error, "creating");
  }
};

export const deletePost = async (req, res) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    return res.status(200).json({ success: true, message: "Post deleted" });
  } catch (error) {
    return serverError(res, error, "deleting");
  }
};
