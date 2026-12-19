import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`flex flex-col items-center justify-center rounded-3xl border border-white/5 bg-gray-900/50 px-6 py-12 text-center backdrop-blur-xl ${className}`}
  >
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
      {icon}
    </div>
    <h3 className="text-lg font-bold text-white">{title}</h3>
    {description && (
      <p className="mt-1 max-w-md text-sm text-gray-400">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
