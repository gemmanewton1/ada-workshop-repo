import NearbyCard from "./NearbyCard";
import EmptyState from "./EmptyState";

const NearbyList = ({
  users,
  currentUser,
  palIds,
  pendingIds,
  sendingIds,
  onConnect,
}) => {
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
        <NearbyCard
          key={u.id || u.username}
          user={u}
          currentUser={currentUser}
          isPal={Boolean(palIds?.has(u.id))}
          pending={Boolean(pendingIds?.has(u.id))}
          sending={Boolean(sendingIds?.has(u.id))}
          onConnect={onConnect}
        />
      ))}
    </div>
  );
};

export default NearbyList;
