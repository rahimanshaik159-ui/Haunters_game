import { memo } from 'react';

const ProgressBar = memo(({
  value = 0,
  max = 100,
  size = 'md',
  showLabel = false,
  label,
  variant = 'default',
  animated = false,
  striped = false,
  className = '',
}) => {
  const percentage = Math.max(0, Math.min(100, (value / max) * 100));

  const variantColors = {
    default: 'bg-gradient-to-r from-[var(--civilian)] to-[var(--civilian-glow)]',
    haunter: 'bg-gradient-to-r from-[var(--haunter)] to-[var(--haunter-glow)]',
    civilian: 'bg-gradient-to-r from-[var(--civilian)] to-[var(--civilian-glow)]',
    health: 'bg-gradient-to-r from-[var(--health)] to-[var(--health-glow)]',
    reward: 'bg-gradient-to-r from-[var(--reward)] to-[var(--reward-glow)]',
    danger: 'bg-gradient-to-r from-[var(--danger)] to-[var(--danger-glow)]',
  };

  const sizeStyles = {
    xs: 'h-1',
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
    xl: 'h-4',
  };

  const backgroundStyle = {
    backgroundColor: 'var(--bar-bg)',
    borderRadius: '9999px',
    overflow: 'hidden',
    width: '100%',
  };

  const barStyle = {
    borderRadius: '9999px',
    transition: 'width 300ms ease-out, background-color 200ms',
    background: variantColors[variant] || variantColors.default,
    height: sizeStyles[size] || sizeStyles.md,
    width: `${percentage}%`,
  };

  return (
    <div className="w-full overflow-hidden rounded-full bg-[var(--bar-bg)]" style={backgroundStyle}>
      <div
        className={[
          'rounded-full transition-all duration-300 ease-out',
          sizeStyles[size] || sizeStyles.md,
        ].join(' ')}
        style={{
          ...barStyle,
          width: `${percentage}%`,
          background: variantColors[variant] || variantColors.default,
        }}
        role="progressbar"
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || `Progress: ${Math.round(percentage)}%`}
      >
        {striped && (
          <div className="absolute inset-0 bg-[rgba(255,255,255,0.15)] animate-pulse" />
        )}
      </div>
      {(showLabel || label) && (
        <div className="flex items-center justify-between mt-1.5 text-xs text-[var(--muted)]">
          <span>{label || `${Math.round(percentage)}%`}</span>
          {value !== undefined && <span>{value}/{max}</span>}
        </div>
      )}
    </div>
  );
});

ProgressBar.displayName = 'ProgressBar';

export default ProgressBar;