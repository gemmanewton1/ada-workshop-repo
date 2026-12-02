import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import EmptyState from "../Components/EmptyState";
import Icon from "../Components/Icon";
import Loading from "../Components/Loading";
import PostForm from "../Components/PostForm";
import PostList from "../Components/PostList";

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
        api.get(`/forums/${id}/posts?limit=200`),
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
      setError("Couldn't publish your post. Try again.");
      throw err;
    }
  };

  const addReply = async (parentId, body) => {
    setError("");
    try {
      await api.post(`/forums/${id}/posts`, { body, parentId });
      await load();
    } catch (err) {
      setError("Couldn't publish your reply. Try again.");
      throw err;
    }
  };

  if (loading && !forum) return <Loading label="Opening forum…" />;

  if (error && !forum) {
    return (
      <section className="view">
        <p role="alert" className="alert error">{error}</p>
        <Link to="/forums">Back to forums</Link>
      </section>
    );
  }

  if (!forum) {
    return (
      <section className="view">
        <EmptyState icon="forum" title="Forum not found">
          It may have been removed. <Link to="/forums">Back to forums</Link>
        </EmptyState>
      </section>
    );
  }

  return (
    <section className="view forum-detail">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/forums">Forums</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{forum.name}</span>
      </nav>

      <header className="forum-header">
        <div className="forum-header-meta">
          <span className="forum-kind">{forum.kind}</span>
          {forum.areaLabel && (
            <span className="rough-area">
              <Icon name="pin" size={15} />
              {forum.areaLabel}
            </span>
          )}
        </div>
        <h1>{forum.name}</h1>
        {forum.description && <p className="lede">{forum.description}</p>}
      </header>

      {error && <p role="alert" className="alert error">{error}</p>}

      <div className="composer-card">
        <div className="section-head">
          <h2>Start a conversation</h2>
        </div>
        {/* Keep the form mounted so multiple posts can be added in a row. */}
        <PostForm onSubmit={addPost} />
      </div>

      <div className="section-head">
        <h2>Conversation</h2>
        <span className="count-pill">{posts.length}</span>
      </div>

      <PostList posts={posts} onReply={addReply} />
    </section>
  );
};

export default ForumDetail;
