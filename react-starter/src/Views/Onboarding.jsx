import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import AvatarBuilder from "../Components/AvatarBuilder";
import BrandMark from "../Components/BrandMark";
import Button from "../Components/Button";
import Chip from "../Components/Chip";
import Icon from "../Components/Icon";
import OnboardingArt from "../Components/OnboardingArt";
import ProgressSteps from "../Components/ProgressSteps";
import { DEFAULT_AVATAR_VALUE } from "../Components/Avatar";

const STEPS = [
  { label: "Your area" },
  { label: "What you need" },
  { label: "Your avatar" },
  { label: "Connect" },
];

const TITLES = [
  "Where are you, roughly?",
  "What would help right now?",
  "Pick a face that feels like you.",
  "How would you like to connect?",
];

const HINTS = [
  "A town or postcode is enough. We never store an exact address.",
  "Choose anything that feels true. There are no wrong answers, and you can change this later.",
  "A simple avatar, not a photo. Shuffle until it feels right.",
  "Contact is only shared when you both accept. You can change this later.",
];

const PRECISIONS = [
  { value: "1km", label: "About 1 km" },
  { value: "5km", label: "About 5 km" },
  { value: "hidden", label: "Hide me" },
];

const NEED_CHOICES = [
  { value: "listening", label: "Someone to listen" },
  { value: "company", label: "Company" },
  { value: "local-activity", label: "Local activities" },
  { value: "activity-buddy", label: "An activity buddy" },
  { value: "local-help", label: "Local help" },
  { value: "penpal", label: "A pen pal" },
  { value: "email-pal", label: "An email pal" },
];

const CONTACT_MODES = [
  {
    value: "forum_only",
    label: "Forum only",
    hint: "Post and reply in forums. No direct contact.",
    icon: "forum",
  },
  {
    value: "penpal",
    label: "Pen pal",
    hint: "Exchange letters once you both accept.",
    icon: "mail",
  },
  {
    value: "email_pal",
    label: "Email pal",
    hint: "Share email only after mutual accept.",
    icon: "send",
  },
];

const DRAFT_KEY = "nearby.onboarding.draft";

const splitList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const needLabel = (value) => NEED_CHOICES.find((item) => item.value === value)?.label || value;

const Points = () => (
  <ul className="onboarding-points">
    <li>
      <Icon name="pin" size={18} />
      <span>Rough areas only — you choose how precise.</span>
    </li>
    <li>
      <Icon name="lock" size={18} />
      <span>Contact is shared only when you both opt in.</span>
    </li>
    <li>
      <Icon name="users" size={18} />
      <span>Change any of this later in your profile.</span>
    </li>
  </ul>
);

const Onboarding = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const headingRef = useRef(null);
  const hydrated = useRef(false);

  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [saving, setSaving] = useState(false);

  const [area, setArea] = useState({ label: "", city: "", region: "", country: "" });
  const [precision, setPrecision] = useState("5km");
  const [precise, setPrecise] = useState(null); // transient; server re-coarsens
  const [needs, setNeeds] = useState([]);
  const [interests, setInterests] = useState("");
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR_VALUE });
  const [contactMode, setContactMode] = useState("forum_only");
  const [shareEmail, setShareEmail] = useState(false);
  const [sharePostal, setSharePostal] = useState(false);
  const [postal, setPostal] = useState("");
  const [lonelinessFocus, setLonelinessFocus] = useState(["youth", "elderly"]);

  // Restore a draft once, so Back and refreshes never lose answers.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.area) setArea((current) => ({ ...current, ...draft.area }));
      if (draft.precision) setPrecision(draft.precision);
      if (Array.isArray(draft.needs)) setNeeds(draft.needs);
      if (typeof draft.interests === "string") setInterests(draft.interests);
      if (draft.avatar) setAvatar({ ...DEFAULT_AVATAR_VALUE, ...draft.avatar });
      if (draft.contactMode) setContactMode(draft.contactMode);
      if (typeof draft.shareEmail === "boolean") setShareEmail(draft.shareEmail);
      if (typeof draft.sharePostal === "boolean") setSharePostal(draft.sharePostal);
      if (typeof draft.postal === "string") setPostal(draft.postal);
      if (Array.isArray(draft.lonelinessFocus)) setLonelinessFocus(draft.lonelinessFocus);
    } catch {
      /* ignore malformed drafts */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist answers, but never the transient exact coordinates.
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          area,
          precision,
          needs,
          interests,
          avatar,
          contactMode,
          shareEmail,
          sharePostal,
          postal,
          lonelinessFocus,
        })
      );
    } catch {
      /* ignore storage errors */
    }
  }, [area, precision, needs, interests, avatar, contactMode, shareEmail, sharePostal, postal, lonelinessFocus]);

  useEffect(() => {
    if (started) headingRef.current?.focus();
  }, [started, step]);

  const toggleNeed = (value) =>
    setNeeds((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );

  const toggleFocus = (value) =>
    setLonelinessFocus((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );

  const useMyLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Location isn't available in this browser. Enter your area instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Sent to the server for coarsening. Not stored exactly. Cleared after submit.
        setPrecise({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      () => setError("Couldn't get your location. Enter your area instead."),
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const validateArea = () => {
    if (!area.label.trim()) {
      setFieldError("Please enter your area so people know roughly where you are.");
      return false;
    }
    setFieldError("");
    return true;
  };

  const next = () => {
    setError("");
    if (step === 0 && !validateArea()) return;
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const back = () => {
    setError("");
    if (step === 0) setStarted(false);
    else setStep((current) => current - 1);
  };

  const submit = async (event) => {
    event.preventDefault();

    // Pressing Enter mid-flow advances rather than submitting early.
    if (step < STEPS.length - 1) {
      next();
      return;
    }
    if (!validateArea()) {
      setStarted(true);
      setStep(0);
      return;
    }

    setSaving(true);
    setError("");
    const effectiveHidden = precision === "hidden";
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
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore storage errors */
      }
      navigate("/nearby");
    } catch {
      setError("Couldn't save your answers. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!started) {
    return (
      <section className="onboarding onboarding--cover" aria-labelledby="onboarding-title">
        <div className="onboarding-brand">
          <div className="onboarding-art">
            <OnboardingArt />
          </div>
          <p className="eyebrow">A calmer way to find people</p>
          <h1 id="onboarding-title">
            Hello{user?.displayName ? `, ${user.displayName}` : ""}. Let&apos;s find your people.
          </h1>
          <p className="lede">
            Nearby connects you with roughly-local people, low-pressure communities, and pen pals.
            No exact location, no in-app chat.
          </p>
          <Points />
        </div>

        <div className="onboarding-panel">
          <div className="onboarding-card">
            <p className="eyebrow">Welcome</p>
            <h2>Two minutes, a few questions.</h2>
            <p>
              We&apos;ll ask where you roughly are, what would help, and how you&apos;d like to
              connect. You can skip anything you&apos;re unsure about.
            </p>
            <Button onClick={() => setStarted(true)}>
              Get started <Icon name="arrowRight" size={18} />
            </Button>
            <p className="form-note">Everything can be changed later in your profile.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <form className="onboarding onboarding--steps" onSubmit={submit} noValidate aria-labelledby="step-title">
      <aside className="onboarding-brand">
        <BrandMark size={40} />
        <p className="eyebrow">Nearby</p>
        <h2>A few small questions.</h2>
        <p className="lede">
          Honest answers make better matches. Nothing here is permanent, and you can skip what
          doesn&apos;t fit.
        </p>
        <Points />
      </aside>

      <div className="onboarding-panel">
        <div className="onboarding-card">
          <ProgressSteps current={step} total={STEPS.length} label={STEPS[step].label} />
          <p className="sr-only" aria-live="polite">
            Step {step + 1} of {STEPS.length}: {STEPS[step].label}
          </p>

          <div className="step" key={step}>
            <h1 id="step-title" className="step-title" ref={headingRef} tabIndex={-1}>
              {TITLES[step]}
            </h1>
            <p className="step-hint">{HINTS[step]}</p>

            {step === 0 && (
              <>
                <div className="field">
                  <label htmlFor="area-label">Area / town / postcode</label>
                  <input
                    id="area-label"
                    value={area.label}
                    onChange={(event) => {
                      setArea({ ...area, label: event.target.value });
                      if (fieldError) setFieldError("");
                    }}
                    onBlur={() => {
                      if (!area.label.trim()) validateArea();
                    }}
                    aria-invalid={fieldError ? "true" : undefined}
                    aria-describedby={fieldError ? "area-error" : "area-hint"}
                    placeholder="e.g. London, SE1"
                    autoComplete="address-level2"
                  />
                  <p id="area-hint" className="field-hint">
                    A town or postcode is enough. We never store an exact address.
                  </p>
                  {fieldError && (
                    <p id="area-error" className="field-error" role="alert">
                      {fieldError}
                    </p>
                  )}
                </div>

                <details className="onboarding-details">
                  <summary>Add city, region or country (optional)</summary>
                  <div className="field-grid">
                    <div className="field">
                      <label htmlFor="area-city">City</label>
                      <input
                        id="area-city"
                        value={area.city}
                        onChange={(event) => setArea({ ...area, city: event.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="area-region">Region</label>
                      <input
                        id="area-region"
                        value={area.region}
                        onChange={(event) => setArea({ ...area, region: event.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="area-country">Country</label>
                      <input
                        id="area-country"
                        value={area.country}
                        onChange={(event) => setArea({ ...area, country: event.target.value })}
                      />
                    </div>
                  </div>
                </details>

                <fieldset className="field-set">
                  <legend>How precise should your area be?</legend>
                  <div className="segmented" role="radiogroup" aria-label="Location precision">
                    {PRECISIONS.map((option) => {
                      const active = precision === option.value;
                      return (
                        <label
                          key={option.value}
                          className={`segmented-option${active ? " is-active" : ""}`}
                        >
                          <input
                            type="radio"
                            name="precision"
                            value={option.value}
                            checked={active}
                            onChange={() => setPrecision(option.value)}
                          />
                          <span>{option.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="form-note">Rough areas only. Exact coordinates are never stored.</p>
                </fieldset>

                <div className="inline-action">
                  <Button variant="secondary" onClick={useMyLocation}>
                    <Icon name="pin" size={18} /> Use my approximate location
                  </Button>
                  <p className="form-note">
                    {precise
                      ? "Location captured — it will be coarsened before saving."
                      : "Optional. Nothing is stored exactly."}
                  </p>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="field">
                  <span className="field-label">What would help right now?</span>
                  <div className="chips" role="group" aria-label="What you need">
                    {NEED_CHOICES.map((option) => (
                      <Chip
                        key={option.value}
                        checked={needs.includes(option.value)}
                        onChange={() => toggleNeed(option.value)}
                      >
                        {option.label}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="interests">
                    Things you enjoy <span className="field-optional">(optional)</span>
                  </label>
                  <input
                    id="interests"
                    value={interests}
                    onChange={(event) => setInterests(event.target.value)}
                    placeholder="gardening, reading, walking, music"
                  />
                  <p className="field-hint">
                    Separate with commas. Shared interests make starting easier.
                  </p>
                </div>

                <fieldset className="field-set">
                  <legend>Who would you like to meet?</legend>
                  <div className="chips">
                    <Chip
                      checked={lonelinessFocus.includes("youth")}
                      onChange={() => toggleFocus("youth")}
                    >
                      Younger people
                    </Chip>
                    <Chip
                      checked={lonelinessFocus.includes("elderly")}
                      onChange={() => toggleFocus("elderly")}
                    >
                      Older people
                    </Chip>
                  </div>
                  <p className="form-note">Leave both selected to meet everyone.</p>
                </fieldset>
              </>
            )}

            {step === 2 && (
              <>
                <AvatarBuilder value={avatar} onChange={setAvatar} />
                <p className="form-note">
                  Not a photo — just a friendly face. You can change it anytime.
                </p>
              </>
            )}

            {step === 3 && (
              <>
                <fieldset className="field-set">
                  <legend>How would you like to connect?</legend>
                  <div className="contact-modes">
                    {CONTACT_MODES.map((mode) => {
                      const active = contactMode === mode.value;
                      return (
                        <label
                          key={mode.value}
                          className={`contact-mode-card${active ? " is-active" : ""}`}
                        >
                          <input
                            type="radio"
                            name="contact-mode"
                            value={mode.value}
                            checked={active}
                            onChange={() => setContactMode(mode.value)}
                          />
                          <Icon name={mode.icon} />
                          <span className="contact-mode-copy">
                            <strong>{mode.label}</strong>
                            <span>{mode.hint}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {contactMode === "email_pal" && (
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={shareEmail}
                      onChange={(event) => setShareEmail(event.target.checked)}
                    />
                    Share my email only with mutually-accepted email pals
                  </label>
                )}

                {contactMode === "penpal" && (
                  <>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={sharePostal}
                        onChange={(event) => setSharePostal(event.target.checked)}
                      />
                      Share my postal address only with mutually-accepted pen pals
                    </label>
                    {sharePostal && (
                      <div className="field">
                        <label htmlFor="postal">Postal address</label>
                        <input
                          id="postal"
                          value={postal}
                          onChange={(event) => setPostal(event.target.value)}
                        />
                      </div>
                    )}
                  </>
                )}

                <div className="notice">
                  <Icon name="lock" size={18} />
                  <p>
                    <strong>Demo only.</strong> No real safeguarding, age verification, or
                    moderation yet. No in-app chat. Contact is revealed only on mutual accept and
                    opt-in.
                  </p>
                </div>

                <div className="review">
                  <h3>Does this look right?</h3>
                  <dl className="review-list">
                    <dt>Area</dt>
                    <dd>{area.label || "—"}</dd>
                    <dt>Visibility</dt>
                    <dd>
                      {precision === "hidden"
                        ? "Hidden from the map"
                        : `About ${precision === "1km" ? "1 km" : "5 km"}`}
                    </dd>
                    <dt>Looking for</dt>
                    <dd>{needs.map(needLabel).join(", ") || "—"}</dd>
                    <dt>Interests</dt>
                    <dd>{splitList(interests).join(", ") || "—"}</dd>
                    <dt>Connect</dt>
                    <dd>{CONTACT_MODES.find((mode) => mode.value === contactMode)?.label}</dd>
                  </dl>
                </div>
              </>
            )}
          </div>

          {error && (
            <p role="alert" className="alert error">
              {error}
            </p>
          )}

          <div className="step-actions">
            <Button variant="ghost" onClick={back}>
              <Icon name="arrowLeft" size={18} /> Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={next}>
                Next <Icon name="arrowRight" size={18} />
              </Button>
            ) : (
              <Button type="submit" disabled={saving}>
                {saving ? "Joining…" : "Join Nearby"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
};

export default Onboarding;
