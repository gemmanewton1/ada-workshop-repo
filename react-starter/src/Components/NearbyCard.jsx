import Avatar from "./Avatar";

const NearbyCard = ({ user, onConnect }) => (
  <article className="nearby-card">
    <div className="nearby-card-head">
      <Avatar config={user.avatar} size={48} label={`${user.displayName} avatar`} />
      <div>
        <h3>{user.displayName}</h3>
        <p className="rough-area">{user.area?.label || user.geo?.label || "Rough area hidden"}</p>
      </div>
    </div>

    {user.interests?.length > 0 && (
      <div className="chips">
        {user.interests.slice(0, 5).map((i) => (
          <span key={i} className="chip">{i}</span>
        ))}
      </div>
    )}

    {user.needs?.length > 0 && (
      <div className="chips">
        {user.needs.slice(0, 4).map((n) => (
          <span key={n} className="chip chip-need">{n}</span>
        ))}
      </div>
    )}

    <div className="card-actions">
      <span className="contact-mode">{user.contact?.mode || "forum_only"}</span>
      {onConnect && (
        <button type="button" onClick={() => onConnect(user)}>
          Connect
        </button>
      )}
    </div>
  </article>
);

export default NearbyCard;
