const ForumList = ({ forums, onSelect }) => {
  if (!forums || forums.length === 0) return <p className="empty">No forums yet. Create one.</p>;
  return (
    <ul className="forum-list">
      {forums.map((f) => (
        <li key={f.id || f.slug} className="forum-item">
          <button type="button" className="forum-open" onClick={() => onSelect && onSelect(f)}>
            <strong>{f.name}</strong>
            <span className="forum-kind">{f.kind}</span>
          </button>
          {f.areaLabel && <span className="rough-area">{f.areaLabel}</span>}
          {f.description && <p>{f.description}</p>}
        </li>
      ))}
    </ul>
  );
};

export default ForumList;
