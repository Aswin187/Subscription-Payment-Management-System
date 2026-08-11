import React from 'react';
import Button from './Button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'An error occurred',
  message = 'Failed to retrieve details from the server.',
  onRetry,
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-12 text-center bg-rose-950/10 border border-rose-900/20 rounded-2xl">
      <div className="p-4 bg-rose-500/10 rounded-full text-rose-500 border border-rose-500/20 mb-4">
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h3 className="text-base font-bold text-rose-400 mb-1">{title}</h3>
      <p className="text-sm text-neutral-400 max-w-sm mb-5 leading-relaxed">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
};
export default ErrorState;
