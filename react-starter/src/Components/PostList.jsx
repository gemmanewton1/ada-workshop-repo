import { useState } from "react";
import EmptyState from "./EmptyState";
import Icon from "./Icon";
import PostAuthor from "./PostAuthor";
import PostForm from "./PostForm";

const byOldest = (a, b) => (a.createdAt || "").localeCompare(b.createdAt || "");

const PostList = ({ posts, onReply }) => {
  const [replyingTo, setReplyingTo] = useState(null);

  if (!posts || posts.length === 0) {
    return (
      <EmptyState icon="forum" title="No posts yet">
        Say hello, or ask a small question to get things started.
      </EmptyState>
    );
  }

  const ids = new Set(posts.map((p) => p.id || p._id));
  const repliesByParent = posts.reduce((acc, p) => {
    if (p.parentId) (acc[p.parentId] ||= []).push(p);
    return acc;
  }, {});

  // Keep orphans (parent outside the fetched page) visible rather than dropping them.
  const topLevel = posts.filter((p) => !p.parentId || !ids.has(p.parentId));

  const submitReply = async (parentId, body) => {
    await onReply(parentId, body);
    setReplyingTo(null);
  };

  return (
    <ul className="post-list">
      {topLevel.map((p) => {
        const id = p.id || p._id;
        const replies = (repliesByParent[id] || []).slice().sort(byOldest);
        const name = p.authorName || p.authorUsername || "this post";
        return (
          <li key={id} className="post">
            <PostAuthor post={p} />
            <p className="post-body">{p.body}</p>

            {onReply && replyingTo !== id && (
              <div className="post-actions">
                <button type="button" className="link-button" onClick={() => setReplyingTo(id)}>
                  <Icon name="mail" size={16} /> Reply
                </button>
              </div>
            )}

            {onReply && replyingTo === id && (
              <div className="reply-composer">
                <PostForm
                  label={`Reply to ${name}`}
                  submitLabel="Reply"
                  autoFocus
                  onCancel={() => setReplyingTo(null)}
                  onSubmit={(body) => submitReply(id, body)}
                />
              </div>
            )}

            {replies.length > 0 && (
              <ul className="reply-list">
                {replies.map((r) => (
                  <li key={r.id || r._id} className="post post-reply">
                    <PostAuthor post={r} size={28} />
                    <p className="post-body">{r.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default PostList;
