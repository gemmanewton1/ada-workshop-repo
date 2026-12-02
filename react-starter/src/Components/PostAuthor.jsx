import Avatar from "./Avatar";

const formatWhen = (iso) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const PostAuthor = ({ post, size = 32 }) => {
  const name = post.authorName || post.authorUsername || "Member";
  const showUsername = post.authorUsername && post.authorUsername !== name;
  const when = formatWhen(post.createdAt);

  return (
    <div className="post-head">
      <Avatar config={post.authorAvatar} size={size} label={name} />
      <span className="post-author">
        <span className="post-author-name">
          <strong>{name}</strong>
          {showUsername && <span className="author-username">@{post.authorUsername}</span>}
        </span>
        {when && (
          <time className="post-time" dateTime={post.createdAt}>
            {when}
          </time>
        )}
      </span>
    </div>
  );
};

export default PostAuthor;
