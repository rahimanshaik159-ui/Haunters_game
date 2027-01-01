import { forwardRef } from 'react';

export const Button = forwardRef((
  {
    children,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    fullWidth = false,
    className = '',
    type = 'button',
    onClick,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedby,
    ...props
  }, ref) => {
    const baseStyles = `
      inline-flex items-center justify-center gap-2
      font-semibold transition-all duration-200 ease-out
      rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none
      active:scale-[0.98] touch-action-manipulation
      select-none whitespace-nowrap
    `;

    const variantStyles = {
      primary: 'bg-gradient-to-r from-[var(--haunter)] to-[var(--haunter-glow)] text-white hover:brightness-110 active:brightness-95 focus-visible:ring-[var(--haunter)] focus-visible:ring-offset-[var(--bg)] shadow-[0_4px_14px_var(--haunter-glow)]',
      secondary: 'bg-[var(--panel-2)] text-[var(--text)] border border-[var(--border)] hover:bg-[var(--panel-3)] hover:border-[var(--border-strong)] focus-visible:ring-[var(--civilian)] focus-visible:ring-offset-[var(--bg)]',
      ghost: 'bg-transparent text-[var(--text)] hover:bg-[var(--panel-2)] focus-visible:ring-[var(--civilian)] focus-visible:ring-offset-[var(--bg)]',
      danger: 'bg-gradient-to-r from-[var(--danger)] to-[var(--haunter)] text-white hover:brightness-110 active:brightness-95 focus-visible:ring-[var(--danger)] focus-visible:ring-offset-[var(--bg)] shadow-[0_4px_14px_rgba(239,68,68,0.4)]',
      success: 'bg-gradient-to-r from-[var(--health)] to-[var(--health-glow)] text-white hover:brightness-110 active:brightness-95 focus-visible:ring-[var(--health)] focus-visible:ring-offset-[var(--bg)] shadow-[0_4px_14px_var(--health-glow)]',
      outline: 'bg-transparent border-2 border-[var(--border)] text-[var(--text)] hover:border-[var(--civilian)] hover:text-[var(--civilian)] focus-visible:ring-[var(--civilian)] focus-visible:ring-offset-[var(--bg)]',
    };

    const sizeStyles = {
      xs: 'px-3 py-1.5 text-xs gap-1 min-h-[32px]',
      sm: 'px-4 py-2 text-sm gap-2 min-h-[40px]',
      md: 'px-5 py-2.5 text-base gap-2 min-h-[44px]',
      lg: 'px-7 py-3 text-lg gap-3 min-h-[52px]',
      xl: 'px-9 py-4 text-xl gap-3 min-h-[60px]',
    };

    const widthStyle = fullWidth ? 'w-full' : '';

    const classNames = [
      'inline-flex items-center justify-center gap-2',
      'font-semibold transition-all duration-200 ease-out',
      'rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
      'active:scale-[0.98] touch-action-manipulation',
      'select-none whitespace-nowrap',
      variantStyles[variant] || variantStyles.primary,
      sizeStyles[size] || sizeStyles.md,
      fullWidth ? 'w-full' : '',
      className,
    ].filter(Boolean).join(' ');

    return (
      <button
        ref={ref}
        type={type}
        className={classNames}
        disabled={disabled || loading}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedby}
        aria-busy={loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin h-4 w-4 sm:h-5 sm:w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        <span className="flex items-center gap-1.5">{children}</span>
      </button>
    );
  });
Button.displayName = 'Button';
export default Button;