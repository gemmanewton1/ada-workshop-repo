import EmptyState from "./EmptyState";
import Icon from "./Icon";

const ForumList = ({ forums, onSelect }) => {
  if (!forums || forums.length === 0) {
    return (
      <EmptyState icon="forum" title="No forums here yet">
        Start the first one below — local groups and topic boards both work.
      </EmptyState>
    );
  }

  return (
    <ul className="forum-list">
      {forums.map((f) => (
        <li key={f.id || f.slug} className="forum-item">
          <button
            type="button"
            className="forum-card"
            onClick={() => onSelect && onSelect(f)}
          >
            <span className="forum-card-body">
              <span className="forum-card-meta">
                <span className="forum-kind">{f.kind}</span>
                {f.areaLabel && <span className="rough-area">{f.areaLabel}</span>}
              </span>
              <span className="forum-card-title">{f.name}</span>
              {f.description && <span className="forum-card-desc">{f.description}</span>}
              {f.topic && <span className="forum-card-topic">{f.topic}</span>}
            </span>
            <span className="forum-card-arrow" aria-hidden="true">
              <Icon name="arrowRight" size={16} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
};

export default ForumList;
