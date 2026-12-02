import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Avatar from "../Components/Avatar";
import AvatarBuilder from "../Components/AvatarBuilder";
import Button from "../Components/Button";
import { DEFAULT_AVATAR_VALUE } from "../Components/Avatar";

const Profile = () => {
  const { user, setUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [areaLabel, setAreaLabel] = useState(user?.area?.label || "");
  const [needs, setNeeds] = useState((user?.needs || []).join(", "));
  const [interests, setInterests] = useState((user?.interests || []).join(", "));
  const [hidden, setHidden] = useState(!!user?.geo?.hidden);
  const [avatar, setAvatar] = useState(user?.avatar || { ...DEFAULT_AVATAR_VALUE });
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const split = (value) => value.split(",").map((item) => item.trim()).filter(Boolean);

  const save = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await api.patch("/users/me", {
        displayName,
        needs: split(needs),
        interests: split(interests),
        avatar,
      });
      await api.post("/users/me/area", {
        area: { ...(user?.area || {}), label: areaLabel },
        geo: {
          ...(user?.geo || {}),
          hidden,
          precision: hidden ? "hidden" : (user?.geo?.precision || "5km"),
        },
      });
      const me = await api.get("/users/me");
      setUser(me.data);
      setFeedback({ type: "success", text: "Profile saved." });
    } catch {
      setFeedback({ type: "error", text: "Couldn't save your profile. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const saveAvatar = async () => {
    setFeedback(null);
    setSavingAvatar(true);
    try {
      const res = await api.post("/users/me/avatar", avatar);
      setUser(res.data);
      setFeedback({ type: "success", text: "Avatar saved." });
    } catch {
      setFeedback({ type: "error", text: "Couldn't save your avatar. Try again." });
    } finally {
      setSavingAvatar(false);
    }
  };

  const deleteAccount = async () => {
    setFeedback(null);
    try {
      await api.delete("/users/me");
      await logout();
    } catch {
      setFeedback({ type: "error", text: "Couldn't delete your account. Try again." });
    }
  };

  return (
    <section className="view profile">
      <header className="profile-hero">
        <Avatar
          config={user?.avatar}
          size={56}
          label={`${user?.displayName || "Your"} avatar`}
        />
        <div>
          <p className="eyebrow">Profile</p>
          <h1>{user?.displayName || "Your profile"}</h1>
          <p className="profile-handle">
            @{user?.username}
            {user?.area?.label ? ` · ${user.area.label}` : ""}
          </p>
        </div>
      </header>

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={`alert ${feedback.type}`}
        >
          {feedback.text}
        </p>
      )}

      <form className="profile-form" onSubmit={save}>
        <section className="card profile-card">
          <h2>About you</h2>
          <div className="field">
            <label htmlFor="displayName">Display name</label>
            <input
              id="displayName"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
            <p className="field-hint">The name people see on your posts and nearby card.</p>
          </div>

          <div className="field">
            <label htmlFor="areaLabel">Area</label>
            <input
              id="areaLabel"
              value={areaLabel}
              onChange={(event) => setAreaLabel(event.target.value)}
              placeholder="e.g. North London"
            />
            <p className="field-hint">Enter a town, neighbourhood, or postcode.</p>
          </div>

          <label className="checkbox">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(event) => setHidden(event.target.checked)}
            />
            Hide me from Nearby
          </label>
        </section>

        <section className="card profile-card">
          <h2>What you&apos;re looking for</h2>
          <div className="field">
            <label htmlFor="needs">Needs</label>
            <input
              id="needs"
              value={needs}
              onChange={(event) => setNeeds(event.target.value)}
              placeholder="listening, company, local-activity"
            />
            <p className="field-hint">Comma separated. These show as tags on your nearby card.</p>
          </div>

          <div className="field">
            <label htmlFor="interests">Interests</label>
            <input
              id="interests"
              value={interests}
              onChange={(event) => setInterests(event.target.value)}
              placeholder="gardening, reading, walking"
            />
            <p className="field-hint">Comma separated. Shared interests make starting easier.</p>
          </div>
        </section>

        <div className="profile-save">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <p className="form-note">Changes apply to your profile and nearby card.</p>
        </div>
      </form>

      <section className="card profile-card avatar-card">
        <div className="section-head">
          <h2>Avatar</h2>
        </div>
        <AvatarBuilder value={avatar} onChange={setAvatar} />
        <div className="form-actions">
          <Button variant="secondary" onClick={saveAvatar} disabled={savingAvatar}>
            {savingAvatar ? "Saving avatar…" : "Save avatar"}
          </Button>
        </div>
      </section>

      <section className="card profile-card account-card">
        <div>
          <h2>Account</h2>
          <p className="form-note">Log out on this device. Your profile stays saved.</p>
        </div>
        <Button variant="secondary" onClick={logout}>Log out</Button>
      </section>

      <div className="danger-zone">
        <h2>Delete account</h2>
        <p>Deletes your profile, connections, and requests. Your forum posts will no longer be shown.</p>
        {!confirmDelete ? (
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete my data
          </Button>
        ) : (
          <div className="danger-actions">
            <Button variant="danger" onClick={deleteAccount}>Confirm delete</Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Profile;
