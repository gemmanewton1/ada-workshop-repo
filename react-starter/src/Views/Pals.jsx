import { useEffect, useState } from "react";
import api from "../services/api";
import PalList from "../Components/PalList";
import ContactCard from "../Components/ContactCard";

const Pals = () => {
  const [requests, setRequests] = useState([]);
  const [pals, setPals] = useState([]);
  const [contacts, setContacts] = useState({});
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [r, p] = await Promise.all([api.get("/pals/requests"), api.get("/pals")]);
      setRequests(r.data);
      setPals(p.data);
      setError("");
    } catch {
      setError("Couldn't load pals.");
    }
  };

  useEffect(() => { load(); }, []);

  const respond = async (req, status) => {
    try {
      await api.patch(`/pals/requests/${req.id || req._id}`, { status });
      await load();
      if (status === "accepted") await loadContacts();
    } catch {
      setError("Couldn't respond.");
    }
  };

  const loadContacts = async () => {
    try {
      const p = await api.get("/pals");
      const entries = await Promise.all(
        p.data.map(async (pal) => {
          try {
            const res = await api.get(`/pals/${pal.id || pal._id}/contact`);
            return [pal.id || pal._id, res.data];
          } catch {
            return [pal.id || pal._id, null];
          }
        })
      );
      setContacts(Object.fromEntries(entries));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => { if (pals.length) loadContacts(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pals.length]);

  return (
    <section className="view">
      <h1>Pals</h1>
      <p className="lede">Pen pal + email pal via mutual consent. No in-app chat. Contact revealed only if both opt in.</p>
      {error && <p role="alert" className="alert error">{error}</p>}
      <PalList requests={requests} pals={pals} onRespond={respond} />
      <div className="contacts">
        {Object.entries(contacts).map(([id, c]) => <ContactCard key={id} contact={c} />)}
      </div>
    </section>
  );
};

export default Pals;
