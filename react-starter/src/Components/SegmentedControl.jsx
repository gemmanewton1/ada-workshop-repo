import Icon from "./Icon";

const SegmentedControl = ({ label, name, value, onChange, options }) => (
  <div className="segmented" role="radiogroup" aria-label={label}>
    {options.map((option) => {
      const active = value === option.value;
      return (
        <label key={option.value} className={`segmented-option${active ? " is-active" : ""}`}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={active}
            onChange={() => onChange(option.value)}
          />
          {option.icon && <Icon name={option.icon} size={17} />}
          <span>{option.label}</span>
        </label>
      );
    })}
  </div>
);

export default SegmentedControl;
