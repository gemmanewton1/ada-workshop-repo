import Avatar from "./Avatar";

const PostList = ({ posts }) => {
  if (!posts || posts.length === 0) return <p className="empty">No posts yet. Say hello.</p>;
  return (
    <ul className="post-list">
      {posts.map((p) => (
        <li key={p.id || p._id} className="post">
          <div className="post-head">
            <Avatar config={p.authorAvatar} size={32} label={p.authorName || p.authorUsername || "Member"} />
            <span className="post-author">
              <strong>{p.authorName || p.authorUsername || "Member"}</strong>
              {p.authorUsername && <span className="author-username">@{p.authorUsername}</span>}
            </span>
          </div>
          <p>{p.body}</p>
        </li>
      ))}
    </ul>
  );
};

export default PostList;
