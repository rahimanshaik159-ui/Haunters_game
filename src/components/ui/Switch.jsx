import { memo, forwardRef } from 'react';

const Switch = memo(forwardRef((
  {
    checked,
    onChange,
    disabled = false,
    className = '',
    'aria-label': ariaLabel,
    id,
    name,
    ...props
  }, ref) => {
    const switchId = id || `switch-${Math.random().toString(36).substr(2, 9)}`;

    return (
      <label
        className={[
          'relative inline-flex items-center cursor-pointer',
          disabled && 'opacity-50 cursor-not-allowed',
          className,
        ].filter(Boolean).join(' ')}
      >
        <input
          ref={ref}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(e) => !disabled && onChange(e.target.checked)}
          id={switchId}
          name={name}
          className="sr-only peer"
          aria-label={ariaLabel}
          {...props}
        />
        <span
          className={`
            relative inline-block h-6 w-11 flex-shrink-0
            rounded-full border-2 transition-all duration-200 ease-out
            peer-focus-visible:outline-none peer-focus-visible:ring-2
            peer-focus-visible:ring-[var(--focus-ring)] peer-focus-visible:ring-offset-2
            peer-focus-visible:ring-offset-[var(--bg)]
            peer-disabled:opacity-50 peer-disabled:cursor-not-allowed
            after:content-[''] after:absolute after:top-0.5 after:left-[2px]
            after:h-5 after:w-5 after:rounded-full after:bg-white
            after:transition-transform after:duration-200 after:ease-out
            after:shadow-md
            peer-checked:after:translate-x-5
            peer-checked:bg-[var(--haunter)] peer-checked:border-[var(--haunter)]
            border-2 border-[var(--border)] bg-[var(--border)]
            peer-disabled:opacity-50 peer-disabled:cursor-not-allowed
          `}
          aria-hidden="true"
        >
          <svg
            className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-100 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <svg
            className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-white opacity-100 peer-checked:opacity-0 transition-opacity duration-100 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </span>
        <input
          ref={ref}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(e) => !disabled && onChange(e.target.checked)}
          id={switchId}
          name={name}
          className="sr-only peer"
          aria-label={ariaLabel}
          {...props}
        />
      </label>
    );
  });
);

Switch.displayName = 'Switch';
export default Switch;