const ContactCard = ({ contact }) => {
  if (!contact) return null;
  return (
    <div className="contact-card">
      <strong>Contact (mutual + opted-in)</strong>
      {contact.email ? <p>Email: {contact.email}</p> : <p>Email not shared.</p>}
      {contact.postal ? <p>Postal: {contact.postal}</p> : <p>Postal not shared.</p>}
    </div>
  );
};

export default ContactCard;
