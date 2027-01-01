import { forwardRef, useId } from 'react';

const Input = forwardRef((
  {
    label,
    type = 'text',
    placeholder,
    value,
    onChange,
    onBlur,
    error,
    hint,
    disabled = false,
    required = false,
    readonly = false,
    className = '',
    'aria-describedby': ariaDescribedby,
    leftIcon,
    rightIcon,
    ...props
  }, ref) => {
    const id = useId();
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [error && errorId, hint && hintId, props['aria-describedby']].filter(Boolean).join(' ') || undefined;

    const hasError = !!error;
    const hasValue = value !== undefined && value !== null && value !== '';

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium text-[var(--muted)] mb-2">
            {props.required && <span className="text-[var(--haunter)] ml-0.5" aria-hidden="true">*</span>}
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-[var(--muted)] pointer-events-none" aria-hidden="true">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            type={type}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            disabled={disabled}
            readOnly={readonly}
            required={required}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            aria-required={required}
            className={[
              'w-full',
              'px-4 py-3.5 rounded-xl',
              'bg-[var(--panel-2)] border-2',
              'text-[var(--text)] placeholder:text-[var(--muted-strong)]',
              'transition-all duration-200 ease-out',
              'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--bg)]',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'text-base',
              'selection:bg-[var(--civilian-dim)] selection:text-[var(--text)]',
              'pr-12',
              'pl-4',
            ].filter(Boolean).join(' ')}
            style={{
              paddingLeft: leftIcon ? '44px' : '16px',
              paddingRight: rightIcon ? '44px' : '16px',
              borderColor: hasError ? 'var(--danger)' : undefined,
              boxShadow: hasError ? '0 0 0 1px var(--danger)' : undefined,
              backgroundColor: hasValue ? 'var(--panel)' : 'var(--panel-2)',
            }}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--muted)] pointer-events-none" aria-hidden="true">
              {rightIcon}
            </div>
          )}
          {hasError && (
            <div className="absolute inset-0 rounded-xl pointer-events-none border-2 border-[var(--danger)]" aria-hidden="true" />
          )}
          {hasValue && !disabled && !readonly && !hasError && (
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--muted)] hover:text-[var(--text)] transition-colors"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                ref.current?.focus();
                props.onChange?.({ target: { name: props.name, value: '' } });
              }}
              aria-label="Clear input"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
        {error && (
          <p id={errorId} className="mt-2 text-sm text-[var(--danger)] flex items-center gap-1.5" role="alert">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-[var(--muted)] flex items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            {hint}
          </p>
        )}
      </div>
    </div>
  );
});

Input.displayName = 'Input';
export default Input;