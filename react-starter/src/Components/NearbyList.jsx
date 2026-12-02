import NearbyCard from "./NearbyCard";

const NearbyList = ({ users, onConnect }) => {
  if (!users || users.length === 0) {
    return <p className="empty">No one nearby yet. Try a wider area or check back later.</p>;
  }
  return (
    <div className="nearby-list">
      {users.map((u) => (
        <NearbyCard key={u.id || u.username} user={u} onConnect={onConnect} />
      ))}
    </div>
  );
};

export default NearbyList;
