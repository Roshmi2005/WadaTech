import { useState } from "react";
import { StaffPage } from "../../components/staff/StaffShared";
import usePosts, { formatPostDate } from "../../utils/usePosts";
import { createPost, deletePost } from "../../api/posts";
import { getApiErrorMessage } from "../../api/auth";
import PostsStatus from "../../components/citizen/PostsStatus";

const emptyForm = { type: "notice", title: "", date: "", description: "" };

const StaffPosts = () => {
  const feed = usePosts();
  const { posts, setPosts } = feed;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [postFilter, setPostFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const run = async (action, fallback) => {
    setError("");
    setMessage("");
    setSaving(true);
    try {
      setMessage(await action());
    } catch (err) {
      setError(getApiErrorMessage(err, fallback));
    } finally {
      setSaving(false);
    }
  };

  const handleAddPost = (e) => {
    e.preventDefault();
    run(async () => {
      const post = await createPost(form);
      setPosts((prev) => [post, ...prev]);
      setForm(emptyForm);
      return `"${post.title}" is now visible to citizens.`;
    }, "Could not publish post.");
  };

  const handleDeletePost = (id) =>
    run(async () => {
      await deletePost(id);
      setPosts((prev) => prev.filter((p) => p._id !== id));
      return "Post deleted.";
    }, "Could not delete post.");

  const filteredPosts = postFilter === "all" ? posts : posts.filter((p) => p.type === postFilter);

  return (
    <StaffPage title="Notices & Events">
      <form className="post-form" onSubmit={handleAddPost}>
        <select name="type" aria-label="Type" value={form.type} onChange={handleFormChange}>
          <option value="notice">Notice</option>
          <option value="event">Event</option>
        </select>
        <input
          type="text"
          name="title"
          placeholder="Title"
          aria-label="Title"
          required
          minLength={3}
          maxLength={120}
          value={form.title}
          onChange={handleFormChange}
        />
        <input
          type="date"
          name="date"
          aria-label="Date"
          required
          value={form.date}
          onChange={handleFormChange}
        />
        <input
          type="text"
          name="description"
          placeholder="Short description (optional)"
          aria-label="Description"
          maxLength={1000}
          value={form.description}
          onChange={handleFormChange}
        />
        <button type="submit" disabled={saving}>Post</button>
      </form>
      {error && <p className="service-error" role="alert">{error}</p>}
      {message && <p className="service-success" role="status">{message}</p>}

      <div className="post-filter">
        <button
          className={postFilter === "all" ? "active" : ""}
          onClick={() => setPostFilter("all")}
        >
          All
        </button>
        <button
          className={postFilter === "notice" ? "active" : ""}
          onClick={() => setPostFilter("notice")}
        >
          Notices
        </button>
        <button
          className={postFilter === "event" ? "active" : ""}
          onClick={() => setPostFilter("event")}
        >
          Events
        </button>
      </div>

      <PostsStatus feed={feed} empty={!filteredPosts.length} emptyText="No posts yet.">
      <div className="post-list">
        {filteredPosts.map((post) => (
          <div className="post-card" key={post._id}>
            <span className={`post-tag post-tag-${post.type}`}>{post.type}</span>
            <h3>{post.title}</h3>
            <p className="post-date">{formatPostDate(post.date)}</p>
            {post.description && <p className="post-body">{post.description}</p>}
            <button className="delete-post-btn" disabled={saving} onClick={() => handleDeletePost(post._id)}>
              Delete
            </button>
          </div>
        ))}
      </div>
      </PostsStatus>
    </StaffPage>
  );
};

export default StaffPosts;
