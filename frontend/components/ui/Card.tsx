import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  subtitle,
  headerAction,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`bg-white/80 border border-neutral-200 dark:bg-neutral-900/60 dark:border-neutral-800/80 rounded-3xl p-6 md:p-8 shadow-sm dark:shadow-xl shadow-neutral-100 dark:shadow-black/10 backdrop-blur-md transition-colors duration-200 ${className}`}
      {...props}
    >
      {(title || subtitle || headerAction) && (
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200/60 dark:border-neutral-800/60 pb-4 mb-5">
          <div>
            {title && <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">{title}</h3>}
            {subtitle && <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
export default Card;
