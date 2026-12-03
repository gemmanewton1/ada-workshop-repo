const EmptyState = ({ title, children, action }) => (
  <div className="empty-state">
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action}
  </div>
);

export default EmptyState;
