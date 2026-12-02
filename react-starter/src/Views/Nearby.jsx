import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "../Components/Loading";
import NearbyList from "../Components/NearbyList";
import NearbyMap from "../Components/NearbyMap";
import PageHeader from "../Components/PageHeader";
import SegmentedControl from "../Components/SegmentedControl";

const VIEW_OPTIONS = [
  { value: "map", label: "Map", icon: "map" },
  { value: "list", label: "List", icon: "list" },
];

const Nearby = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("map"); // map | list
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api.get("/users/nearby?limit=50")
      .then((res) => { if (!cancelled) { setUsers(res.data); setError(""); } })
      .catch(() => { if (!cancelled) setError("Couldn't load nearby people."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const onConnect = async (user) => {
    setNotice("");
    setActionError("");
    const mode = user.contact?.mode;
    if (!mode || mode === "forum_only" || user.contact?.allowPalRequests === false) return false;
    const kind =
      mode === "penpal"
        ? "penpal"
        : mode === "email_pal"
          ? "email_pal"
          : "direct_message";
    try {
      await api.post("/pals/requests", { toUser: user.id, kind, message: "" });
      setNotice(`Sent a connection request to ${user.displayName}.`);
      return true;
    } catch (err) {
      if (err?.response?.status === 409) {
        setActionError(`You already have a pending request with ${user.displayName}.`);
      } else if (err?.response?.status === 403) {
        setActionError(`${user.displayName} is not accepting pal requests right now.`);
      } else {
        setActionError("Couldn't send request. Try again.");
      }
      return false;
    }
  };

  return (
    <section className="view">
      <PageHeader eyebrow="Around you" title="Nearby">
        People near your area.
      </PageHeader>

      <div className="view-toolbar">
        <SegmentedControl
          label="Choose a view"
          name="nearby-view"
          value={view}
          onChange={setView}
          options={VIEW_OPTIONS}
        />
        {!loading && !error && (
          <p className="result-meta">
            {users.length} {users.length === 1 ? "person" : "people"} nearby
          </p>
        )}
      </div>

      {notice && <p role="status" className="alert success">{notice}</p>}
      {(error || actionError) && <p role="alert" className="alert error">{error || actionError}</p>}

      {loading ? (
        <Loading label="Looking around you…" />
      ) : view === "map" ? (
        <NearbyMap users={users} onConnect={onConnect} />
      ) : (
        <NearbyList users={users} onConnect={onConnect} />
      )}
    </section>
  );
};

export default Nearby;
