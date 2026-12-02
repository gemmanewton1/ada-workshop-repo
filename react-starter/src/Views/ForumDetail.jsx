import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";
import PostList from "../Components/PostList";
import PostForm from "../Components/PostForm";

const ForumDetail = () => {
  const { id } = useParams();
  const [forum, setForum] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [f, p] = await Promise.all([
        api.get(`/forums/${id}`),
        api.get(`/forums/${id}/posts?limit=50`),
      ]);
      setForum(f.data);
      setPosts(p.data);
      setError("");
    } catch {
      setError("Couldn't load forum.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const addPost = async (body) => {
    setError("");
    try {
      await api.post(`/forums/${id}/posts`, { body });
      await load();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Couldn't post.");
      throw err;
    }
  };

  if (loading && !forum) return <p className="loader">Loading…</p>;
  if (error && !forum) return <p role="alert" className="alert error">{error}</p>;
  if (!forum) return <p>Forum not found.</p>;

  return (
    <section className="view">
      <h1>{forum.name}</h1>
      {forum.description && <p>{forum.description}</p>}
      {forum.areaLabel && <p className="rough-area">{forum.areaLabel}</p>}
      {error && <p role="alert" className="alert error">{error}</p>}
      {/* Keep the form mounted so multiple posts can be added in a row. */}
      <PostForm onSubmit={addPost} />
      <PostList posts={posts} />
    </section>
  );
};

export default ForumDetail;
