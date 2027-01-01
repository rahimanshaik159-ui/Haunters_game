import { memo } from 'react';
import { avatarDataUrl } from '../../services/avatar';

const Avatar = memo(({
  avatar,
  name,
  size = 'md',
  team,
  alive = true,
  heading,
  showName = false,
  className = '',
}) => {
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
    xxl: 'w-24 h-24 text-xl',
  };

  const borderColor = team === 'haunter' ? 'var(--haunter)' : 'var(--civilian)';
  const opacity = alive === false ? 0.4 : 1;

  const imageSrc = avatarDataUrl(avatar, 64);
  const initials = name ? name.trim().slice(0, 2).toUpperCase() : '??';

  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <div
        className={`relative ${sizeClasses[size] || 'w-10 h-10'} rounded-full overflow-hidden flex items-center justify-center font-semibold`}
        style={{
          border: `2px solid ${borderColor}`,
          opacity,
          background: 'var(--panel-2)',
        }}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt=""
            className="w-full h-full object-cover rounded-full"
            style={{ opacity: 0.95 }}
          />
        ) : (
          <span style={{ color: 'var(--muted)' }}>{initials}</span>
        )}
        {heading !== undefined && Number.isFinite(heading) && (
          <span
            className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[var(--muted)] flex items-center justify-center"
            style={{
              transform: `rotate(${heading}deg)`,
              transformOrigin: 'center',
            }}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ color: 'var(--text)' }}>
              <path d="M12 2v20M12 2l-4 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </div>
      {showName && <span className="text-xs text-[var(--muted)] truncate max-w-[80px]">{name}</span>}
    </div>
  );
});

Avatar.displayName = 'Avatar';
export { Avatar };