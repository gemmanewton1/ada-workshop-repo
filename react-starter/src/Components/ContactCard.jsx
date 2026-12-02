import Icon from "./Icon";

const ContactCard = ({ contact, person }) => {
  if (!contact) return null;

  const hasEmail = Boolean(contact.email);
  const hasPostal = Boolean(contact.postal);
  if (!hasEmail && !hasPostal) return null;

  return (
    <article className="contact-card">
      <div className="contact-card-head">
        <strong>{person?.displayName || person?.username || "Your pal"}</strong>
        <span className="contact-card-meta">
          <Icon name="lock" size={13} />
          Shared by mutual consent
        </span>
      </div>

      {hasEmail && (
        <p className="contact-line">
          <span>Email</span>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </p>
      )}

      {hasPostal && (
        <p className="contact-line">
          <span>Postal</span>
          {contact.postal}
        </p>
      )}
    </article>
  );
};

export default ContactCard;
