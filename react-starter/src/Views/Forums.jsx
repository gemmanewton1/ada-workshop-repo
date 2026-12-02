import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import ForumList from "../Components/ForumList";

const Forums = () => {
  const [forums, setForums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (kind) params.set("kind", kind);
      if (search) params.set("area", search);
      const res = await api.get(`/forums?${params.toString()}`);
      setForums(res.data);
      setError("");
    } catch {
      setError("Couldn't load forums.");
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [kind]);

  const createForum = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const name = String(form.get("name") || "").trim();
    if (!name) return;
    try {
      await api.post("/forums", {
        name,
        kind: form.get("kind") || "topic",
        areaLabel: String(form.get("areaLabel") || ""),
        topic: String(form.get("topic") || ""),
        description: String(form.get("description") || ""),
      });
      e.target.reset();
      await load();
    } catch {
      setError("Couldn't create forum.");
    }
  };

  return (
    <section className="view">
      <h1>Forums</h1>
      <p className="lede">Local communities + topic forums. No in-app chat; just posts.</p>

      <div className="toolbar">
        <label htmlFor="forum-kind">Type</label>
        <select id="forum-kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">All</option>
          <option value="local">Local</option>
          <option value="topic">Topic</option>
        </select>
        <label htmlFor="forum-search">Area</label>
        <input id="forum-search" value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); load(); } }} />
        <button type="button" onClick={load}>Search</button>
      </div>

      {error && <p role="alert" className="alert error">{error}</p>}
      {loading ? <p className="loader">Loading…</p> : <ForumList forums={forums} onSelect={(f) => navigate(`/forums/${f.id || f.slug}`)} />}

      <details className="create-forum">
        <summary>Create a forum</summary>
        <form onSubmit={createForum}>
          <label>Name<input name="name" required /></label>
          <label>Type<select name="kind"><option value="topic">Topic</option><option value="local">Local</option></select></label>
          <label>Area label<input name="areaLabel" /></label>
          <label>Topic<input name="topic" /></label>
          <label>Description<input name="description" /></label>
          <button type="submit">Create</button>
        </form>
      </details>
    </section>
  );
};

export default Forums;
