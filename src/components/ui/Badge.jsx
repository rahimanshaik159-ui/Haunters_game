import { memo } from 'react';

const Badge = memo(({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
  onClick,
}) => {
  const variantStyles = {
    default: 'bg-[var(--panel-2)] text-[var(--text)] border border-[var(--border)]',
    haunter: 'bg-[var(--haunter-dim)] text-[var(--haunter)] border border-[var(--haunter)]',
    civilian: 'bg-[var(--civilian-dim)] text-[var(--civilian)] border border-[var(--civilian)]',
    health: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    reward: 'bg-[rgba(255,202,69,0.15)] text-[var(--reward)] border border-[var(--reward)]',
    danger: 'bg-[rgba(239,68,68,0.15)] text-[var(--danger)] border border-[var(--danger)]',
    success: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    warning: 'bg-[rgba(255,202,69,0.15)] text-[var(--reward)] border border-[var(--reward)]',
    info: 'bg-[rgba(0,217,255,0.15)] text-[var(--civilian)] border border-[var(--civilian)]',
    ghost: 'bg-transparent text-[var(--muted)] border border-[var(--border)]',
  };

  const sizeStyles = {
    xs: 'px-1.5 py-0.5 text-[10px] gap-0.5',
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-sm gap-1',
    lg: 'px-3 py-1.5 text-base gap-1.5',
  };

  const classNames = [
    'inline-flex items-center gap-1',
    'font-semibold rounded-full',
    'border',
    'transition-all duration-200 ease-out',
    variantStyles[variant] || variantStyles.default,
    sizeStyles[size] || sizeStyles.md,
  ].filter(Boolean).join(' ');

  return (
    <span
      className={`${classNames} ${''}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" aria-hidden="true" />}
      {children}
    </span>
  );
});

Badge.displayName = 'Badge';

export default Badge;