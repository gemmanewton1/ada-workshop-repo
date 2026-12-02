import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import AvatarBuilder from "../Components/AvatarBuilder";
import { DEFAULT_AVATAR_VALUE } from "../Components/Avatar";

const PRECISIONS = [
  { value: "1km", label: "~1 km" },
  { value: "5km", label: "~5 km" },
  { value: "hidden", label: "Hide from map" },
];

const NEED_CHOICES = [
  "listening",
  "company",
  "local-activity",
  "activity-buddy",
  "local-help",
  "penpal",
  "email-pal",
];

function splitList(s) {
  return String(s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [area, setArea] = useState({ label: "", city: "", region: "", country: "" });
  const [precision, setPrecision] = useState("5km");
  const [hidden, setHidden] = useState(false);
  const [precise, setPrecise] = useState(null); // transient; server re-coarsens

  const [needs, setNeeds] = useState([]);
  const [interests, setInterests] = useState("");
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR_VALUE });

  const [contactMode, setContactMode] = useState("forum_only");
  const [shareEmail, setShareEmail] = useState(false);
  const [sharePostal, setSharePostal] = useState(false);
  const [postal, setPostal] = useState("");
  const [lonelinessFocus, setLonelinessFocus] = useState(["youth", "elderly"]);

  const steps = ["Area", "Needs", "Avatar", "Contact"];

  const toggleNeed = (n) =>
    setNeeds((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]));

  const useMyLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Location isn't available in this browser. Enter your area instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Sent to server for coarsening. Not stored exactly. Cleared after submit.
        setPrecise({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => setError("Couldn't get location. Enter your area instead."),
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const effectiveHidden = hidden || precision === "hidden";
    const payload = {
      area,
      geo: {
        cell: "",
        lat: effectiveHidden ? null : precise?.lat ?? null,
        lon: effectiveHidden ? null : precise?.lon ?? null,
        precision: effectiveHidden ? "hidden" : precision,
        hidden: effectiveHidden,
        label: area.label,
      },
      needs,
      interests: splitList(interests),
      avatar,
      lonelinessFocus,
      contact: {
        mode: contactMode,
        shareEmail: contactMode === "email_pal" ? shareEmail : false,
        sharePostal: contactMode === "penpal" ? sharePostal : false,
        postal: contactMode === "penpal" && sharePostal ? postal : "",
      },
    };
    try {
      await api.post("/onboarding", payload);
      setPrecise(null); // don't keep exact location
      navigate("/nearby");
    } catch (err) {
      setError("Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="onboarding" onSubmit={submit} noValidate>
      <h1>Welcome. Let's find your people.</h1>
      <p className="lede">A calm way to find roughly-local people, communities, and pen/email pals. Rough location only.</p>

      <ol className="stepper" aria-label="Onboarding steps">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={i === step ? "active" : ""}>
            {s}
          </li>
        ))}
      </ol>

      {error && <p role="alert" className="form-error">{error}</p>}

      {step === 0 && (
        <fieldset>
          <legend>1. Your area</legend>
          <label htmlFor="area-label">Area / town / postcode</label>
          <input id="area-label" value={area.label} onChange={(e) => setArea({ ...area, label: e.target.value })}
            onBlur={(e) => { if (!e.target.value.trim()) setError("Please enter your area."); }}
            required placeholder="e.g. London, SE1" />
          {error === "Please enter your area." && <p className="form-error">Please enter your area.</p>}

          <label htmlFor="city">City (optional)</label>
          <input id="city" value={area.city} onChange={(e) => setArea({ ...area, city: e.target.value })} />

          <label htmlFor="region">Region (optional)</label>
          <input id="region" value={area.region} onChange={(e) => setArea({ ...area, region: e.target.value })} />

          <label htmlFor="country">Country (optional)</label>
          <input id="country" value={area.country} onChange={(e) => setArea({ ...area, country: e.target.value })} />

          <label htmlFor="precision">Location precision</label>
          <select id="precision" value={precision} onChange={(e) => setPrecision(e.target.value)} disabled={hidden}>
            {PRECISIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>

          <label className="checkbox">
            <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
            Hide me from the map
          </label>

          <button type="button" onClick={useMyLocation}>Use my location (roughly)</button>
          <p className="form-note">
            {precise ? "Got a rough location; it will be coarsened." : "Optional. We never store your exact address."}
          </p>
        </fieldset>
      )}

      {step === 1 && (
        <fieldset>
          <legend>2. What you need + interests</legend>
          <div className="chips" role="group" aria-label="What you need">
            {NEED_CHOICES.map((n) => (
              <label key={n} className="chip chip-toggle">
                <input type="checkbox" checked={needs.includes(n)} onChange={() => toggleNeed(n)} /> {n}
              </label>
            ))}
          </div>
          <label htmlFor="interests">Interests (comma separated)</label>
          <input id="interests" value={interests} onChange={(e) => setInterests(e.target.value)}
            placeholder="gardening, reading, walking, music" />

          <fieldset className="focus">
            <legend>Who this is for</legend>
            <label className="checkbox"><input type="checkbox" checked={lonelinessFocus.includes("youth")}
              onChange={(e) => setLonelinessFocus((p) => e.target.checked ? [...new Set([...p, "youth"])] : p.filter((x) => x !== "youth"))} /> Youth</label>
            <label className="checkbox"><input type="checkbox" checked={lonelinessFocus.includes("elderly")}
              onChange={(e) => setLonelinessFocus((p) => e.target.checked ? [...new Set([...p, "elderly"])] : p.filter((x) => x !== "elderly"))} /> Elderly</label>
          </fieldset>
        </fieldset>
      )}

      {step === 2 && (
        <fieldset>
          <legend>3. Your avatar</legend>
          <AvatarBuilder value={avatar} onChange={setAvatar} />
        </fieldset>
      )}

      {step === 3 && (
        <fieldset>
          <legend>4. Contact preferences</legend>
          <label htmlFor="contact-mode">How you'd like to connect</label>
          <select id="contact-mode" value={contactMode} onChange={(e) => setContactMode(e.target.value)}>
            <option value="forum_only">Forum only</option>
            <option value="penpal">Pen pal (mutual consent)</option>
            <option value="email_pal">Email pal (mutual consent)</option>
          </select>

          {contactMode === "email_pal" && (
            <label className="checkbox"><input type="checkbox" checked={shareEmail} onChange={(e) => setShareEmail(e.target.checked)} />
              Share my email only with mutually-accepted email pals</label>
          )}
          {contactMode === "penpal" && (
            <>
              <label className="checkbox"><input type="checkbox" checked={sharePostal} onChange={(e) => setSharePostal(e.target.checked)} />
                Share my postal address only with mutually-accepted pen pals</label>
              {sharePostal && (
                <label htmlFor="postal">Postal address
                  <input id="postal" value={postal} onChange={(e) => setPostal(e.target.value)} /></label>
              )}
            </>
          )}

          <div className="safeguarding">
            <strong>Demo only.</strong> No real safeguarding, age verification, or moderation in this MVP.
            No in-app chat. Contact is revealed only on mutual accept + opt-in.
          </div>

          <div className="review">
            <h3>Review</h3>
            <p>Area: {area.label || "—"}</p>
            <p>Needs: {needs.join(", ") || "—"}</p>
            <p>Interests: {splitList(interests).join(", ") || "—"}</p>
            <p>Contact: {contactMode}</p>
          </div>
        </fieldset>
      )}

      <div className="step-actions">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)}>Back</button>}
        {step < steps.length - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)}>Next</button>
        ) : (
          <button type="submit" disabled={saving}>{saving ? "Saving…" : "Join"}</button>
        )}
      </div>
    </form>
  );
};

export default Onboarding;
