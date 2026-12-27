import React from 'react';
import './Button.css';

/**
 * UI Button Component
 * @param {Object} props
 * @param {React.ReactNode} props.children - Button content
 * @param {function} [props.onClick] - Click handler
 * @param {'primary'|'secondary'|'danger'|'outline'} [props.variant='primary'] - Button style variant
 * @param {boolean} [props.disabled=false] - Whether the button is disabled
 * @param {string} [props.className=''] - Additional classes
 * @param {string} [props.type='button'] - Button type (button, submit, reset)
 */
const Button = ({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      className={`ui-button ui-button--${variant} ${className}`}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
