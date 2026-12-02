import Icon from "./Icon";

const Chip = ({ checked = false, onChange, children, name }) => (
  <label className={`choice-chip${checked ? " is-checked" : ""}`}>
    <input type="checkbox" checked={checked} onChange={onChange} name={name} />
    <span className="choice-chip-box" aria-hidden="true">
      {checked && <Icon name="check" size={13} />}
    </span>
    <span>{children}</span>
  </label>
);

export default Chip;
