import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ContactCard from "../Components/ContactCard";
import Loading from "../Components/Loading";
import PageHeader from "../Components/PageHeader";
import PalList from "../Components/PalList";

const otherId = (pal, me) => (pal.userA === me ? pal.userB : pal.userA);
const requestPeer = (request, me) => (request.fromUser === me ? request.toUser : request.fromUser);

const Pals = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [pals, setPals] = useState([]);
  const [people, setPeople] = useState({});
  const [contacts, setContacts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    try {
      const [requestRes, palRes] = await Promise.all([
        api.get("/pals/requests"),
        api.get("/pals"),
      ]);
      setRequests(requestRes.data);
      setPals(palRes.data);
      setError("");

      const ids = new Set();
      palRes.data.forEach((pal) => {
        const id = otherId(pal, user?.id);
        if (id) ids.add(id);
      });
      requestRes.data
        .filter((request) => request.status === "pending")
        .forEach((request) => {
          const id = requestPeer(request, user?.id);
          if (id) ids.add(id);
        });

      const entries = await Promise.all(
        [...ids].map(async (id) => {
          try {
            const res = await api.get(`/users/${id}`);
            return [id, res.data];
          } catch {
            return [id, null];
          }
        })
      );
      setPeople(Object.fromEntries(entries));
    } catch {
      setError("Couldn't load pals.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let cancelled = false;

    async function loadContacts() {
      if (!pals.length) {
        setContacts({});
        return;
      }
      const entries = await Promise.all(
        pals.map(async (pal) => {
          const id = pal.id || pal._id;
          try {
            const res = await api.get(`/pals/${id}/contact`);
            return [id, res.data];
          } catch {
            return [id, null];
          }
        })
      );
      if (!cancelled) setContacts(Object.fromEntries(entries));
    }

    loadContacts();
    return () => { cancelled = true; };
  }, [pals]);

  const respond = async (request, status) => {
    const id = request.id || request._id;
    setBusyId(id);
    setError("");
    try {
      await api.patch(`/pals/requests/${id}`, { status });
      await load();
    } catch {
      setError("Couldn't respond to that request.");
    } finally {
      setBusyId("");
    }
  };

  const sharedContacts = pals
    .map((pal) => ({ pal, contact: contacts[pal.id || pal._id] }))
    .filter(({ contact }) => contact && (contact.email || contact.postal));

  return (
    <section className="view">
      <PageHeader
        eyebrow="Mutual connections"
        title="Pals"
        actions={<Link className="button button--secondary" to="/nearby">Find people</Link>}
      >
        Requests and accepted pen pals or email pals.
      </PageHeader>

      {error && <p role="alert" className="alert error">{error}</p>}

      {loading ? (
        <Loading label="Gathering your pals…" />
      ) : (
        <>
          <PalList
            requests={requests}
            pals={pals}
            people={people}
            contacts={contacts}
            currentUserId={user?.id}
            onRespond={respond}
            busyId={busyId}
          />

          {sharedContacts.length > 0 && (
            <section className="contacts-section">
              <div className="section-head">
                <h2>Shared contact details</h2>
                <span className="count-pill">{sharedContacts.length}</span>
              </div>
              <div className="contacts">
                {sharedContacts.map(({ pal, contact }) => (
                  <ContactCard
                    key={pal.id || pal._id}
                    contact={contact}
                    person={people[otherId(pal, user?.id)]}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
};

export default Pals;
