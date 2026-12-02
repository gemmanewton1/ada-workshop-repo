import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../Components/Avatar";
import Button from "../Components/Button";
import EmptyState from "../Components/EmptyState";
import Icon from "../Components/Icon";
import Loading from "../Components/Loading";

const humanise = (value) =>
  String(value || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const CONTACT_LABELS = {
  forum_only: "Forum only",
  penpal: "Pen pal",
  email_pal: "Email pal",
};

const UserProfile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [connectStatus, setConnectStatus] = useState("");
  const [connectError, setConnectError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get(`/users/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!cancelled) setPerson(res.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err?.response?.status === 404
              ? "We couldn't find that member."
              : "Couldn't load this profile right now."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const sendRequest = async () => {
    if (!person?.id) return;
    const mode = person.contact?.mode;
    if (!mode || mode === "forum_only") return;
    setSending(true);
    setConnectStatus("");
    setConnectError("");
    const kind = mode === "penpal" ? "penpal" : "email_pal";
    try {
      await api.post("/pals/requests", { toUser: person.id, kind, message: "" });
      setConnectStatus(`Sent a connection request to ${person.displayName || person.username}.`);
    } catch (err) {
      if (err?.response?.status === 409) {
        setConnectError(`You already have a pending request with ${person.displayName || person.username}.`);
      } else {
        setConnectError("Couldn't send request. Try again.");
      }
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <section className="view profile">
        <Loading label="Loading profile…" />
      </section>
    );
  }

  if (error || !person) {
    return (
      <section className="view profile">
        <EmptyState icon="users" title="Profile unavailable">
          {error || "This member couldn't be loaded."}
        </EmptyState>
        <p className="user-profile-back">
          <Link to="/nearby">
            <Icon name="arrowLeft" size={14} /> Back to Nearby
          </Link>
        </p>
      </section>
    );
  }

  const name = person.displayName || person.username || "Nearby member";
  const areaParts = [person.area?.label, person.area?.city, person.area?.region, person.area?.country]
    .map((p) => String(p || "").trim())
    .filter(Boolean);
  const uniqueArea = [...new Set(areaParts)].join(" · ") || person.geo?.label || "Area not shared";
  const isMe = currentUser?.id && currentUser.id === person.id;
  const contactMode = person.contact?.mode || "forum_only";
  const canConnect = !isMe && contactMode !== "forum_only";

  return (
    <section className="view profile user-profile">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/nearby">
          <Icon name="arrowLeft" size={14} /> Back to Nearby
        </Link>
      </nav>

      <header className="profile-hero user-profile-hero">
        <Avatar config={person.avatar} size={72} label={`${name} avatar`} />
        <div className="user-profile-identity">
          <p className="eyebrow">Member profile</p>
          <h1>{name}</h1>
          <p className="profile-handle">
            {person.username ? `@${person.username}` : ""}
            {person.username && uniqueArea ? " · " : ""}
            {uniqueArea}
          </p>
        </div>
        <span className="contact-mode">
          {CONTACT_LABELS[contactMode] || humanise(contactMode)}
        </span>
      </header>

      {connectStatus && <p role="status" className="alert success">{connectStatus}</p>}
      {connectError && <p role="alert" className="alert error">{connectError}</p>}

      <section className="profile-card">
        <h2>Approximate area</h2>
        <p className="rough-area">
          <Icon name="pin" size={15} />
          <span>{person.geo?.hidden ? "Area hidden by member" : uniqueArea}</span>
        </p>
      </section>

      <section className="profile-card">
        <h2>Looking for</h2>
        {person.needs?.length > 0 ? (
          <div className="chips" aria-label="Looking for">
            {person.needs.map((need) => (
              <span key={need} className="chip chip-need">{humanise(need)}</span>
            ))}
          </div>
        ) : (
          <p className="form-note">Nothing listed yet.</p>
        )}
      </section>

      <section className="profile-card">
        <h2>Interests</h2>
        {person.interests?.length > 0 ? (
          <div className="chips" aria-label="Interests">
            {person.interests.map((interest) => (
              <span key={interest} className="chip">{interest}</span>
            ))}
          </div>
        ) : (
          <p className="form-note">No interests listed yet.</p>
        )}
      </section>

      <section className="profile-card user-profile-connect">
        <div>
          <h2>Connect</h2>
          <p className="form-note">
            {isMe
              ? "This is how your public profile looks to other members."
              : contactMode === "forum_only"
                ? "This member prefers connecting in forums rather than direct requests."
                : `${contactMode === "email_pal" ? "Send an email pal request." : "Send a pen pal request."} Contact details are only shared if you both accept.`}
          </p>
        </div>
        {isMe ? (
          <Link to="/profile" className="button button--secondary">
            Edit profile
          </Link>
        ) : canConnect ? (
          <Button
            onClick={sendRequest}
            disabled={sending || Boolean(connectStatus)}
          >
            {connectStatus ? "Request sent" : sending ? "Sending…" : "Connect"}
          </Button>
        ) : null}
      </section>
    </section>
  );
};

export default UserProfile;
