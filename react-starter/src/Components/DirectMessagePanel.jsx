import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Avatar from "./Avatar";
import Button from "./Button";
import Icon from "./Icon";

function formatMsgTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function daysRemaining(expiresIso) {
  if (!expiresIso) return 7;
  const exp = new Date(expiresIso).getTime();
  if (Number.isNaN(exp)) return 7;
  const diff = Math.ceil((exp - Date.now()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(7, diff));
}

const DirectMessagePanel = ({ peer, currentUser, canMessage = true, onMessageSent }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const listEndRef = useRef(null);

  const peerId = peer?.id;
  const peerName = peer?.displayName || peer?.username || "Your pal";

  useEffect(() => {
    if (!peerId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");

    const fetchMessages = async () => {
      try {
        const res = await api.get(`/messages/${encodeURIComponent(peerId)}?limit=50`);
        if (!cancelled) {
          setMessages(Array.isArray(res.data) ? res.data : []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.detail || "Couldn't load direct messages."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMessages();
    const poll = setInterval(fetchMessages, 10000);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [peerId]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  const send = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !peerId || sending) return;

    setSending(true);
    setError("");
    try {
      const res = await api.post(`/messages/${encodeURIComponent(peerId)}`, { body });
      setMessages((prev) => [...prev, res.data]);
      setDraft("");
      onMessageSent?.(res.data);
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Couldn't send message. Try again."
      );
    } finally {
      setSending(false);
    }
  };

  if (!peer) return null;

  return (
    <section className="dm-panel" aria-label={`Direct messages with ${peerName}`}>
      <header className="dm-header">
        <Link to={`/users/${encodeURIComponent(peer.id)}`} className="avatar-link">
          <Avatar config={peer.avatar} size={36} label={`${peerName} avatar`} />
        </Link>
        <div className="dm-peer">
          <h3>
            <Link to={`/users/${encodeURIComponent(peer.id)}`}>{peerName}</Link>
          </h3>
          {peer.username && <p className="dm-handle">@{peer.username}</p>}
        </div>
        <span className="dm-ttl-badge" title="Messages automatically delete after 7 days">
          <Icon name="lock" size={12} /> 7-day rolling
        </span>
      </header>

      <p className="dm-notice">
        Messages automatically clear after 7 days — this space is meant for getting to know each other.
      </p>

      {error && <p role="alert" className="alert error">{error}</p>}

      <div className="dm-messages" role="log" aria-live="polite">
        {loading ? (
          <p className="form-note">Loading messages…</p>
        ) : messages.length === 0 ? (
          <p className="empty">No messages yet. Say hello to {peerName}!</p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === currentUser?.id;
            const days = daysRemaining(msg.expiresAt);
            return (
              <div
                key={msg.id || msg._id || `${msg.createdAt}-${msg.senderId}`}
                className={`dm-bubble${mine ? " is-mine" : ""}`}
              >
                <p className="dm-body">{msg.body}</p>
                <span className="dm-meta">
                  {formatMsgTime(msg.createdAt)} · clears in {days}d
                </span>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {canMessage ? (
        <form className="dm-composer" onSubmit={send}>
          <label className="sr-only" htmlFor="dm-input">
            Message {peerName}
          </label>
          <input
            id="dm-input"
            value={draft}
            maxLength={1000}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Write a message to ${peerName}…`}
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !draft.trim()}>
            {sending ? "Sending…" : "Send"}
          </Button>
        </form>
      ) : (
        <p className="form-note dm-disabled">
          Direct messaging is turned off in communication settings for one of you.
        </p>
      )}
    </section>
  );
};

export default DirectMessagePanel;
