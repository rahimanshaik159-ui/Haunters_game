import { forwardRef } from 'react';

const Card = forwardRef((
  {
    children,
    variant = 'default',
    padding = 'md',
    hover = false,
    className = '',
    onClick,
    ...props
  }, ref) => {
    const variantStyles = {
      default: 'bg-[var(--panel)] border border-[var(--border)]',
      elevated: 'bg-[var(--panel)] border border-[var(--border-strong)] shadow-[0_8px_32px_var(--shadow-lg)]',
      outlined: 'bg-transparent border-2 border-[var(--border)]',
      ghost: 'bg-[var(--panel-2)] border border-[var(--border)]',
      glass: 'bg-[rgba(20,28,40,0.7)] border border-[var(--border)] backdrop-blur-sm',
      haunter: 'bg-[var(--panel)] border border-[var(--haunter)] shadow-[0_0_24px_var(--haunter-soft)]',
      civilian: 'bg-[var(--panel)] border border-[var(--civilian)] shadow-[0_0_24px_var(--civilian-soft)]',
      reward: 'bg-[var(--panel)] border border-[var(--reward)] shadow-[0_0_24px_rgba(251,191,36,0.15)]',
      danger: 'bg-[var(--panel)] border border-[var(--danger)] shadow-[0_0_24px_rgba(239,68,68,0.15)]',
    };

    const paddingStyles = {
      none: '',
      xs: 'p-3',
      sm: 'p-4',
      md: 'p-5',
      lg: 'p-6',
      xl: 'p-8',
    };

    const hoverStyle = hover ? 'hover:shadow-[0_12px_40px_var(--shadow-lg)] hover:border-[var(--border-strong)] transition-all duration-300 ease-out cursor-pointer' : '';

    const classNames = [
      'rounded-2xl',
      paddingStyles[padding] || 'p-5',
      variantStyles[variant] || 'bg-[var(--panel)] border border-[var(--border)]',
      hoverStyle,
      'transition-all duration-200 ease-out',
      'break-words',
    ].filter(Boolean).join(' ');

    const Component = onClick ? 'button' : 'div';

    return (
      <Component
        ref={ref}
        className={`relative overflow-hidden rounded-2xl ${className}`}
        onClick={onClick}
        style={{ touchAction: onClick ? 'manipulation' : 'auto' }}
        {...props}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-transparent" />
        {props.children}
      </Component>
    );
  });

Card.displayName = 'Card';
export { Card };