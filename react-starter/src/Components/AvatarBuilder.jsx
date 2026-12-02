import Avatar, { DEFAULT_AVATAR_VALUE } from "./Avatar";
import Button from "./Button";
import Icon from "./Icon";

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

const humanise = (value) => value.charAt(0).toUpperCase() + value.slice(1);

const AvatarBuilder = ({ value, onChange }) => {
  const avatar = { ...DEFAULT_AVATAR_VALUE, ...(value || {}) };

  const update = (key, next) => onChange({ ...avatar, [key]: next });

  const shuffle = () => {
    const next = { ...avatar, style: "custom" };
    Object.entries(OPTIONS).forEach(([key, options]) => {
      next[key] = options[Math.floor(Math.random() * options.length)];
    });
    onChange(next);
  };

  return (
    <fieldset className="avatar-builder">
      <legend>Your avatar</legend>

      <div className="avatar-preview">
        <Avatar config={avatar} size={64} label="Avatar preview" />
        <div className="avatar-preview-copy">
          <strong>Avatar preview</strong>
          <p className="form-note">No photo required.</p>
          <Button variant="secondary" onClick={shuffle}>
            <Icon name="shuffle" size={16} /> Shuffle
          </Button>
        </div>
      </div>

      <div className="avatar-controls">
        {Object.entries(OPTIONS).map(([key, options]) => (
          <label key={key} htmlFor={`avatar-${key}`}>
            {LABELS[key]}
            <select
              id={`avatar-${key}`}
              value={avatar[key]}
              onChange={(event) => update(key, event.target.value)}
            >
              {options.map((option) => (
                <option key={option} value={option}>
                  {humanise(option)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export default AvatarBuilder;
