import api from "./axios";

export const getPosts = async (type) => {
  const { data } = await api.get("/api/posts", { params: type ? { type } : {} });
  return data.data.posts;
};

export const createPost = async (post) => {
  const { data } = await api.post("/api/posts", post);
  return data.data.post;
};

export const deletePost = async (id) => {
  await api.delete(`/api/posts/${id}`);
};
