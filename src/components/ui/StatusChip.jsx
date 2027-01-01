import { memo } from 'react';

const StatusChip = memo(({
  variant = 'default',
  children,
  icon,
  dot = false,
  className = '',
  onClick,
}) => {
  const variantStyles = {
    default: 'bg-[var(--panel-2)] text-[var(--text)] border border-[var(--border)]',
    haunter: 'bg-[var(--haunter-soft)] text-[var(--haunter)] border border-[var(--haunter)]',
    civilian: 'bg-[var(--civilian-soft)] text-[var(--civilian)] border border-[var(--civilian)]',
    health: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    reward: 'bg-[rgba(251,191,36,0.15)] text-[var(--reward)] border border-[var(--reward)]',
    danger: 'bg-[rgba(239,68,68,0.15)] text-[var(--danger)] border border-[var(--danger)]',
    success: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    warning: 'bg-[rgba(251,191,36,0.15)] text-[var(--reward)] border border-[var(--reward)]',
    info: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    ghost: 'bg-transparent text-[var(--muted)] border border-[var(--border)]',
    online: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    offline: 'bg-[rgba(239,68,68,0.15)] text-[var(--danger)] border border-[var(--danger)]',
    poor: 'bg-[rgba(251,191,36,0.15)] text-[var(--reward)] border border-[var(--reward)]',
    sync: 'bg-[rgba(34,197,94,0.15)] text-[var(--health)] border border-[var(--health)]',
    syncing: 'bg-[rgba(251,191,36,0.15)] text-[var(--reward)] border border-[var(--reward)]',
  };

  const classNames = [
    'inline-flex items-center gap-1.5',
    'font-medium rounded-full',
    'border',
    'transition-all duration-200 ease-out',
    variantStyles[variant] || variantStyles.default,
  ].filter(Boolean).join(' ');

  return (
    <span
      className={`${classNames} ${className}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" aria-hidden="true" />}
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
    </span>
  );
});

StatusChip.displayName = 'StatusChip';
export default StatusChip;