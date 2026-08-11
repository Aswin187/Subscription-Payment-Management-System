import React from 'react';

interface BadgeProps {
  content: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  content,
  variant = 'neutral',
  className = '',
}) => {
  const baseStyle = 'inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase';

  const variants = {
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    error: 'bg-rose-500/10 text-rose-600 dark:text-rose-450 border border-rose-500/20',
    info: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20',
    neutral: 'bg-neutral-100 text-neutral-600 border border-neutral-250 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700',
  };

  return (
    <span className={`${baseStyle} ${variants[variant]} ${className}`}>
      {content}
    </span>
  );
};
export default Badge;
