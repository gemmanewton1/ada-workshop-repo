import { useState } from "react";

const PostForm = ({ onSubmit }) => {
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setError("Write something first.");
      return;
    }
    if (trimmed.length > 2000) {
      setError("Posts are limited to 2000 characters.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      // Keep the form mounted; only clear after a successful POST.
      await onSubmit(trimmed);
      setBody("");
    } catch {
      // Parent shows the error; preserve typed text for retry.
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="post-form" onSubmit={submit} noValidate>
      <label htmlFor="post-body">Add a post</label>
      <textarea
        id="post-body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onBlur={() => (body.trim() === "" ? setError("Write something first.") : setError(""))}
        maxLength={2000}
        rows={3}
      />
      {error && <p role="alert" className="form-error">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? "Posting…" : "Post"}</button>
    </form>
  );
};

export default PostForm;
