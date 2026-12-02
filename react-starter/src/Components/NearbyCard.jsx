import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Icon from "./Icon";

const humanise = (value) =>
  String(value || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const CONTACT_LABELS = {
  forum_only: "Forum only",
  direct_message: "Direct messages",
  penpal: "Pen pal",
  email_pal: "Email pal",
};

const NearbyCard = ({ user, onConnect }) => {
  const name = user.displayName || user.username || "Nearby member";
  const area = user.area?.label || user.geo?.label || "Area not shared";
  const needs = (user.needs || []).slice(0, 4);
  const interests = (user.interests || []).slice(0, 5);

  const profilePath = user.id ? `/users/${encodeURIComponent(user.id)}` : null;

  return (
    <article className="nearby-card">
      <div className="nearby-card-head">
        {profilePath ? (
          <Link to={profilePath} className="avatar-link" aria-label={`View ${name}'s profile`}>
            <Avatar config={user.avatar} size={36} label={`${name} avatar`} />
          </Link>
        ) : (
          <Avatar config={user.avatar} size={36} label={`${name} avatar`} />
        )}
        <div className="nearby-card-id">
          <h3>{profilePath ? <Link to={profilePath}>{name}</Link> : name}</h3>
          {user.username && <p className="nearby-handle">@{user.username}</p>}
        </div>
        <span className="contact-mode">
          {CONTACT_LABELS[user.contact?.mode] || humanise(user.contact?.mode) || "Forum only"}
        </span>
      </div>

      <p className="rough-area nearby-area">
        <Icon name="pin" size={14} />
        {area}
      </p>

      {needs.length > 0 && (
        <div className="chips" aria-label="Looking for">
          {needs.map((need) => (
            <span key={need} className="chip chip-need">{humanise(need)}</span>
          ))}
        </div>
      )}

      {interests.length > 0 && (
        <div className="chips" aria-label="Interests">
          {interests.map((interest) => (
            <span key={interest} className="chip">{interest}</span>
          ))}
        </div>
      )}

      {onConnect &&
        user.contact?.allowPalRequests !== false &&
        user.contact?.mode &&
        user.contact.mode !== "forum_only" && (
        <div className="card-actions">
          <button type="button" className="button button--secondary" onClick={() => onConnect(user)} aria-label={`Connect with ${name}`}>
            Connect
          </button>
        </div>
      )}
    </article>
  );
};

export default NearbyCard;
