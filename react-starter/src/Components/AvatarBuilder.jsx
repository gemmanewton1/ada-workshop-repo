import Avatar, { DEFAULT_AVATAR_VALUE } from "./Avatar";

const OPTIONS = {
  skin: ["pale", "warm", "tan", "brown", "dark"],
  hair: ["short", "long", "curly", "none"],
  hairColor: ["black", "brown", "blonde", "gray", "red"],
  eyes: ["happy", "neutral"],
  mouth: ["smile", "flat"],
  accessory: ["none", "glasses", "hat"],
  expression: ["smile", "neutral"],
  background: ["blue", "green", "orange", "purple", "gray"],
};

const LABELS = {
  skin: "Skin tone",
  hair: "Hair",
  hairColor: "Hair color",
  eyes: "Eyes",
  mouth: "Mouth",
  accessory: "Accessory",
  expression: "Expression",
  background: "Background",
};

const AvatarBuilder = ({ value, onChange }) => {
  const avatar = { ...DEFAULT_AVATAR_VALUE, ...(value || {}) };

  const update = (key, v) => onChange({ ...avatar, [key]: v });

  return (
    <fieldset className="avatar-builder">
      <legend>Your avatar</legend>
      <div className="avatar-preview">
        <Avatar config={avatar} size={88} label="Avatar preview" />
      </div>
      <div className="avatar-controls">
        {Object.entries(OPTIONS).map(([key, opts]) => (
          <label key={key} htmlFor={`avatar-${key}`}>
            {LABELS[key]}
            <select id={`avatar-${key}`} value={avatar[key]} onChange={(e) => update(key, e.target.value)}>
              {opts.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="form-note">Stored as a small config; no photo; no external service.</p>
    </fieldset>
  );
};

export default AvatarBuilder;
