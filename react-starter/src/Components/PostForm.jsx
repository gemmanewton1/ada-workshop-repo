import { useState } from "react";

const PostForm = ({ onSubmit }) => {
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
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
    setError("");
    onSubmit(trimmed);
    setBody("");
  };

  return (
    <form className="post-form" onSubmit={submit} noValidate>
      <label htmlFor="post-body">Add a post</label>
      <textarea id="post-body" value={body} onChange={(e) => setBody(e.target.value)}
        onBlur={() => body.trim() === "" ? setError("Write something first.") : setError("")}
        maxLength={2000} rows={3} />
      {error && <p role="alert" className="form-error">{error}</p>}
      <button type="submit">Post</button>
    </form>
  );
};

export default PostForm;
