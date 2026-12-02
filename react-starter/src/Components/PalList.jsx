const PalList = ({ requests, pals, onRespond }) => (
  <div className="pal-lists">
    <section>
      <h3>Incoming requests</h3>
      {requests.filter((r) => r.status === "pending").length === 0 ? (
        <p className="empty">No pending requests.</p>
      ) : (
        <ul>
          {requests.filter((r) => r.status === "pending").map((r) => (
            <li key={r.id || r._id}>
              <span>{r.kind}</span>
              {r.message && <p>{r.message}</p>}
              <button type="button" onClick={() => onRespond(r, "accepted")}>Accept</button>
              <button type="button" onClick={() => onRespond(r, "declined")}>Decline</button>
            </li>
          ))}
        </ul>
      )}
    </section>
    <section>
      <h3>Your pals</h3>
      {pals.length === 0 ? <p className="empty">No pals yet.</p> : (
        <ul>
          {pals.map((p) => <li key={p.id || p._id}>{p.kind}</li>)}
        </ul>
      )}
    </section>
  </div>
);

export default PalList;
