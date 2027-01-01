import { memo, forwardRef } from 'react';

const Alert = memo(forwardRef(({
  variant = 'info',
  title,
  children,
  onClose,
  className = '',
  action,
  icon = true,
}, ref) => {
  const variantStyles = {
    info: 'bg-[var(--info-bg)] border-[var(--info-border)] text-[var(--info-text)]',
    success: 'bg-[var(--success-bg)] border-[var(--success-border)] text-[var(--success-text)]',
    warning: 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--warning-text)]',
    error: 'bg-[var(--alert-bg)] border-[var(--alert-border)] text-[var(--alert-text)]',
    haunter: 'bg-[var(--haunter-dim)] border-[var(--haunter)] text-[var(--haunter)]',
    civilian: 'bg-[var(--civilian-dim)] border-[var(--civilian)] text-[var(--civilian)]',
  };

  const icons = {
    info: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>,
    success: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    warning: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    error: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
    haunter: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.7 15.1A8.4 8.4 0 0 1 8.9 3.3 8.5 8.5 0 1 0 20.7 15.1Z"/></svg>,
    civilian: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>,
  };

  return (
    <div
      ref={ref}
      className={[
        'relative flex gap-3 p-4 rounded-xl border',
        'animate-slide-up',
        variantStyles[variant] || 'bg-[var(--info-bg)] border-[var(--info-border)] text-[var(--info-text)]',
      ].join(' ')}
      role="alert"
    >
      {icon && <div className="flex-shrink-0 mt-0.5">{icons[variant] || icons.info}</div>}
      <div className="flex-1 min-w-0">
        {title && <h3 className="font-bold text-base mb-1">{title}</h3>}
        <div className="text-sm leading-relaxed">{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="flex-shrink-0 p-1 rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Dismiss"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
      {action && (
        <div className="mt-3 flex items-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
});

Alert.displayName = 'Alert';

export default Alert;