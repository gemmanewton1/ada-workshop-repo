import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Button from "../Components/Button";
import ForumList from "../Components/ForumList";
import Icon from "../Components/Icon";
import Loading from "../Components/Loading";
import PageHeader from "../Components/PageHeader";
import SegmentedControl from "../Components/SegmentedControl";

const KIND_OPTIONS = [
  { value: "", label: "All" },
  { value: "mine", label: "My forums" },
  { value: "local", label: "Local" },
  { value: "topic", label: "Topic" },
];

const Forums = () => {
  const { user } = useAuth();
  const [forums, setForums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createError, setCreateError] = useState("");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const joinedSet = new Set(user?.joinedForums || []);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (kind === "local" || kind === "topic") params.set("kind", kind);
      if (search) params.set("area", search);
      const res = await api.get(`/forums?${params.toString()}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setForums(
        kind === "mine"
          ? list.filter((f) => joinedSet.has(f.slug) || joinedSet.has(f.id) || joinedSet.has(f._id))
          : list
      );
      setError("");
    } catch {
      setError("Couldn't load forums.");
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [kind]);

  const onSearch = (event) => {
    event.preventDefault();
    load();
  };

  const createForum = async (event) => {
    event.preventDefault();
    const formEl = event.target;
    const form = new FormData(formEl);
    const name = String(form.get("name") || "").trim();
    if (!name) {
      setCreateError("Enter a forum name.");
      return;
    }

    setCreateError("");
    try {
      await api.post("/forums", {
        name,
        kind: form.get("kind") || "topic",
        areaLabel: String(form.get("areaLabel") || ""),
        topic: String(form.get("topic") || ""),
        description: String(form.get("description") || ""),
      });
      formEl.reset();
      await load();
    } catch {
      setCreateError("Couldn't create forum. Check the name and try again.");
    }
  };

  return (
    <section className="view">
      <PageHeader eyebrow="Communities" title="Forums">
        Local groups and topic discussions.
      </PageHeader>

      <div className="filter-bar">
        <SegmentedControl
          label="Forum type"
          name="forum-kind"
          value={kind}
          onChange={setKind}
          options={KIND_OPTIONS}
        />

        <form className="search-form" onSubmit={onSearch} role="search">
          <label className="sr-only" htmlFor="forum-search">Search forums by area</label>
          <span className="search-icon" aria-hidden="true"><Icon name="search" size={16} /></span>
          <input
            id="forum-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by area"
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </div>

      {error && <p role="alert" className="alert error">{error}</p>}

      {loading ? (
        <Loading label="Gathering forums…" />
      ) : (
        <>
          <p className="result-meta">
            {forums.length} {forums.length === 1 ? "forum" : "forums"}
            {search ? ` matching “${search}”` : ""}
          </p>
          <ForumList
            forums={forums}
            onSelect={(forum) => navigate(`/forums/${forum.id || forum.slug}`)}
          />
        </>
      )}

      <details className="create-forum">
        <summary>
          <Icon name="spark" size={16} />
          Start a forum
        </summary>

        <form className="form-card" onSubmit={createForum} noValidate>
          <p className="form-note">Give it a clear name. You can add an area for local groups.</p>

          {createError && <p role="alert" className="alert error">{createError}</p>}

          <div className="field-grid">
            <div className="field">
              <label htmlFor="forum-name">Name</label>
              <input id="forum-name" name="name" required maxLength={120} />
            </div>

            <div className="field">
              <label htmlFor="forum-kind-create">Type</label>
              <select id="forum-kind-create" name="kind" defaultValue="topic">
                <option value="topic">Topic</option>
                <option value="local">Local</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="forum-area">Area label</label>
              <input id="forum-area" name="areaLabel" placeholder="e.g. North London" />
            </div>

            <div className="field">
              <label htmlFor="forum-topic">Topic</label>
              <input id="forum-topic" name="topic" placeholder="e.g. Walking" />
            </div>
          </div>

          <div className="field">
            <label htmlFor="forum-description">Description</label>
            <textarea id="forum-description" name="description" rows={3} />
          </div>

          <Button type="submit">Create forum</Button>
        </form>
      </details>
    </section>
  );
};

export default Forums;
