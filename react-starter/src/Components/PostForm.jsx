import { useId, useState } from "react";

const MAX_LENGTH = 2000;

const PostForm = ({
  onSubmit,
  label = "Add a post",
  submitLabel = "Post",
  autoFocus = false,
  onCancel,
}) => {
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const textareaId = useId();
  const errorId = useId();

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setError("Write something first.");
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setError(`Posts are limited to ${MAX_LENGTH} characters.`);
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
      <label htmlFor={textareaId}>{label}</label>
      <textarea
        id={textareaId}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onBlur={() => (body.trim() === "" ? setError("Write something first.") : setError(""))}
        maxLength={MAX_LENGTH}
        rows={3}
        autoFocus={autoFocus}
        placeholder="Share a thought, a question, or a hello…"
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      <div className="post-form-meta">
        <span className="form-note">Be kind. Posts are visible to everyone in this forum.</span>
        <span className="char-count">{body.length}/{MAX_LENGTH}</span>
      </div>
      {error && <p id={errorId} role="alert" className="form-error">{error}</p>}
      <div className="post-form-actions">
        <button type="submit" disabled={saving}>{saving ? "Posting…" : submitLabel}</button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default PostForm;
