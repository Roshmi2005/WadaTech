import { useState } from "react";
import { StaffPage } from "../../components/staff/StaffShared";
import { usePosts } from "../../components/staff/useStaff";

const emptyForm = { type: "notice", title: "", date: "", description: "" };

const StaffPosts = () => {
  const [posts, setPosts] = usePosts();
  const [postFilter, setPostFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddPost = (e) => {
    e.preventDefault();
    if (!form.title || !form.date) return;
    setPosts((prev) => [{ id: Date.now(), ...form }, ...prev]);
    setForm(emptyForm);
  };

  const handleDeletePost = (id) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const filteredPosts = postFilter === "all" ? posts : posts.filter((p) => p.type === postFilter);

  return (
    <StaffPage title="Notices & Events">
      <form className="post-form" onSubmit={handleAddPost}>
        <select name="type" value={form.type} onChange={handleFormChange}>
          <option value="notice">Notice</option>
          <option value="event">Event</option>
        </select>
        <input
          type="text"
          name="title"
          placeholder="Title"
          value={form.title}
          onChange={handleFormChange}
        />
        <input
          type="date"
          name="date"
          value={form.date}
          onChange={handleFormChange}
        />
        <input
          type="text"
          name="description"
          placeholder="Short description (optional)"
          value={form.description}
          onChange={handleFormChange}
        />
        <button type="submit">Post</button>
      </form>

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

      <div className="post-list">
        {filteredPosts.map((post) => (
          <div className="post-card" key={post.id}>
            <span className={`post-tag post-tag-${post.type}`}>{post.type}</span>
            <h3>{post.title}</h3>
            <p className="post-date">{post.date}</p>
            {post.description && <p>{post.description}</p>}
            <button className="delete-post-btn" onClick={() => handleDeletePost(post.id)}>
              Delete
            </button>
          </div>
        ))}
        {filteredPosts.length === 0 && <p>No posts yet.</p>}
      </div>
    </StaffPage>
  );
};

export default StaffPosts;
