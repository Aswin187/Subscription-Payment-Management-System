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
      className={`bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-6 shadow-xl shadow-black/10 backdrop-blur-md ${className}`}
      {...props}
    >
      {(title || subtitle || headerAction) && (
        <div className="flex items-center justify-between gap-4 border-b border-neutral-800/60 pb-4 mb-5">
          <div>
            {title && <h3 className="text-lg font-bold text-neutral-100">{title}</h3>}
            {subtitle && <p className="text-xs text-neutral-400 mt-1">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
export default Card;
