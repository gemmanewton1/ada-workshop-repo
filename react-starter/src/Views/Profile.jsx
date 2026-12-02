import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import AvatarBuilder from "../Components/AvatarBuilder";
import { DEFAULT_AVATAR_VALUE } from "../Components/Avatar";

const Profile = () => {
  const { user, setUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [areaLabel, setAreaLabel] = useState(user?.area?.label || "");
  const [needs, setNeeds] = useState((user?.needs || []).join(", "));
  const [interests, setInterests] = useState((user?.interests || []).join(", "));
  const [hidden, setHidden] = useState(!!user?.geo?.hidden);
  const [avatar, setAvatar] = useState(user?.avatar || { ...DEFAULT_AVATAR_VALUE });
  const [msg, setMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const split = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

  const save = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      await api.patch("/users/me", {
        displayName,
        needs: split(needs),
        interests: split(interests),
        avatar,
      });
      await api.post("/users/me/area", {
        area: { ...(user?.area || {}), label: areaLabel },
        geo: { ...(user?.geo || {}), hidden, precision: hidden ? "hidden" : (user?.geo?.precision || "5km") },
      });
      const me = await api.get("/users/me");
      setUser(me.data);
      setMsg("Saved.");
    } catch {
      setMsg("Couldn't save.");
    }
  };

  const saveAvatar = async () => {
    try {
      const res = await api.post("/users/me/avatar", avatar);
      setUser(res.data);
      setMsg("Avatar saved.");
    } catch {
      setMsg("Couldn't save avatar.");
    }
  };

  const deleteAccount = async () => {
    try {
      await api.delete("/users/me");
      await logout();
    } catch {
      setMsg("Couldn't delete.");
    }
  };

  return (
    <section className="view">
      <h1>Profile</h1>
      <form onSubmit={save}>
        <label htmlFor="displayName">Display name<input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></label>
        <label htmlFor="areaLabel">Area<input id="areaLabel" value={areaLabel} onChange={(e) => setAreaLabel(e.target.value)} /></label>
        <label htmlFor="needs">Needs (comma separated)<input id="needs" value={needs} onChange={(e) => setNeeds(e.target.value)} /></label>
        <label htmlFor="interests">Interests (comma separated)<input id="interests" value={interests} onChange={(e) => setInterests(e.target.value)} /></label>
        <label className="checkbox"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> Hide me from the map</label>
        <button type="submit">Save</button>
      </form>

      <h2>Avatar</h2>
      <AvatarBuilder value={avatar} onChange={setAvatar} />
      <button type="button" onClick={saveAvatar}>Save avatar</button>

      {msg && <p role="status" className="alert success">{msg}</p>}

      <div className="danger-zone">
        <h2>Delete account</h2>
        <p>Removes your profile and requests. Posts are tombstoned. Demo only.</p>
        {!confirmDelete ? (
          <button type="button" className="delete-btn" onClick={() => setConfirmDelete(true)}>Delete my data</button>
        ) : (
          <div>
            <button type="button" className="delete-btn" onClick={deleteAccount}>Confirm delete</button>
            <button type="button" onClick={() => setConfirmDelete(false)}>Cancel</button>
          </div>
        )}
      </div>

      <button type="button" onClick={logout}>Log out</button>
    </section>
  );
};

export default Profile;
