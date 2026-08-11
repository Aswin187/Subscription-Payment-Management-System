import React from 'react';

export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Loading data, please wait...',
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-12 text-center">
      <svg className="animate-spin h-10 w-10 text-indigo-500 mb-4" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
      <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 transition-colors duration-200">{message}</p>
    </div>
  );
};
export default LoadingState;
