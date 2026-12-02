import { useEffect, useState } from "react";
import api from "../services/api";
import NearbyMap from "../Components/NearbyMap";
import NearbyList from "../Components/NearbyList";

const Nearby = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("map"); // map | list
  const [notice, setNotice] = useState("");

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
    try {
      await api.post("/pals/requests", { toUser: user.id, kind: "email_pal", message: "" });
      setNotice(`Sent a connection request to ${user.displayName}.`);
    } catch {
      setNotice("Couldn't send request. Try again.");
    }
  };

  return (
    <section className="view">
      <h1>Nearby</h1>
      <p className="lede">Roughly-local people. No exact location. No real-time tracking.</p>

      <div className="view-toggle" role="group" aria-label="View">
        <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Rough map</button>
        <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
      </div>

      {notice && <p role="status" className="alert success">{notice}</p>}
      {error && <p role="alert" className="alert error">{error}</p>}
      {loading ? <p className="loader" aria-live="polite">Loading…</p> : (
        view === "map" ? <NearbyMap users={users} onConnect={onConnect} /> : <NearbyList users={users} onConnect={onConnect} />
      )}
    </section>
  );
};

export default Nearby;
