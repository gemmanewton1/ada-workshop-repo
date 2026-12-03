const Button = ({
  label,
  children,
  onClick,
  type = "button",
  variant = "primary",
  className = "",
  disabled,
  ...rest
}) => (
  <button
    type={type}
    className={`button button--${variant}${className ? ` ${className}` : ""}`}
    onClick={onClick}
    disabled={disabled}
    {...rest}
  >
    {children ?? label}
  </button>
);

export default Button;
