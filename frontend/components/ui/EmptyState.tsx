import React from 'react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No items found',
  message = 'There is no data to display at this time.',
  action,
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-12 text-center bg-neutral-50/50 dark:bg-neutral-900/30 border border-dashed border-neutral-250 dark:border-neutral-850 rounded-3xl transition-colors duration-200">
      <div className="p-4 bg-neutral-100 dark:bg-neutral-900 rounded-full text-neutral-400 dark:text-neutral-600 border border-neutral-200 dark:border-neutral-800 mb-4 transition-colors duration-200">
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
      </div>
      <h3 className="text-base font-bold text-neutral-800 dark:text-neutral-250 mb-1">{title}</h3>
      <p className="text-sm text-neutral-500 max-w-sm mb-5 leading-relaxed">{message}</p>
      {action}
    </div>
  );
};
export default EmptyState;
