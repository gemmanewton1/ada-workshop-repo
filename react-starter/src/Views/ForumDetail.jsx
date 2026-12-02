import { useEffect, useState } from "react";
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

  const load = async () => {
    setLoading(true);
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
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  const addPost = async (body) => {
    try {
      await api.post(`/forums/${id}/posts`, { body });
      await load();
    } catch {
      setError("Couldn't post.");
    }
  };

  if (loading) return <p className="loader">Loading…</p>;
  if (error) return <p role="alert" className="alert error">{error}</p>;
  if (!forum) return <p>Forum not found.</p>;

  return (
    <section className="view">
      <h1>{forum.name}</h1>
      {forum.description && <p>{forum.description}</p>}
      {forum.areaLabel && <p className="rough-area">{forum.areaLabel}</p>}
      <PostForm onSubmit={addPost} />
      <PostList posts={posts} />
    </section>
  );
};

export default ForumDetail;
