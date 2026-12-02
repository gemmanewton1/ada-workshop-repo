import NearbyCard from "./NearbyCard";
import EmptyState from "./EmptyState";

const NearbyList = ({ users, onConnect }) => {
  if (!users || users.length === 0) {
    return (
      <EmptyState icon="users" title="No one nearby yet">
        Try a wider area, or check back a little later.
      </EmptyState>
    );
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
