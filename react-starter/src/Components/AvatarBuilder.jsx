import Avatar, {
  AVATAR_OPTIONS,
  decodeAvatarConfig,
  encodeAvatarConfig,
} from "./Avatar";
import Button from "./Button";
import Icon from "./Icon";

const LABELS = {
  skin: "Skin tone",
  faceShape: "Face shape",
  hair: "Hair",
  hairColor: "Hair color",
  brows: "Eyebrows",
  eyes: "Eyes",
  nose: "Nose",
  mouth: "Mouth",
  outfit: "Clothing",
  outfitColor: "Clothing color",
  accessory: "Accessory",
  pose: "Default pose",
  background: "Backdrop",
};

const humanise = (value) =>
  value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const AvatarBuilder = ({ value, onChange }) => {
  const traits = decodeAvatarConfig(value);

  const update = (key, next) => {
    onChange(encodeAvatarConfig({ ...traits, [key]: next }));
  };

  const shuffle = () => {
    const next = {};
    Object.entries(AVATAR_OPTIONS).forEach(([key, options]) => {
      next[key] = options[Math.floor(Math.random() * options.length)];
    });
    onChange(encodeAvatarConfig(next));
  };

  return (
    <fieldset className="avatar-builder">
      <legend>Your avatar</legend>

      <div className="avatar-preview">
        <Avatar config={value} size={80} label="Avatar preview" />
        <div className="avatar-preview-copy">
          <strong>Preview</strong>
          <Button variant="secondary" onClick={shuffle}>
            <Icon name="shuffle" size={16} /> Shuffle
          </Button>
          <div className="avatar-pose-strip" role="group" aria-label="Try poses">
            {AVATAR_OPTIONS.pose.map((p) => (
              <button
                key={p}
                type="button"
                className={`avatar-pose-btn${traits.pose === p ? " is-active" : ""}`}
                onClick={() => update("pose", p)}
              >
                {humanise(p)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="avatar-controls">
        {Object.entries(AVATAR_OPTIONS).map(([key, options]) => (
          <label key={key} htmlFor={`avatar-${key}`}>
            {LABELS[key]}
            <select
              id={`avatar-${key}`}
              value={traits[key]}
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
