import React from 'react';

export const Spinner: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    className={`animate-spin text-indigo-600 dark:text-indigo-400 ${className}`}
    fill="none"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 5, cols = 5 }) => {
  return (
    <div className="w-full space-y-4 animate-pulse">
      <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-lg w-full" />
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex gap-4">
          {[...Array(cols)].map((_, j) => (
            <div
              key={j}
              className={`h-12 bg-slate-100 dark:bg-slate-700/60 rounded-xl flex-grow ${
                j === 0 ? 'w-1/4' : 'w-1/6'
              }`}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 animate-pulse space-y-4">
      <div className="flex justify-between items-center">
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/3" />
        <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-xl" />
      </div>
      <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/2" />
      <div className="h-3 bg-slate-100 dark:bg-slate-600 rounded-lg w-2/3" />
    </div>
  );
};

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-80 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 animate-pulse space-y-4">
          <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/4" />
          <div className="h-full bg-slate-100 dark:bg-slate-700/50 rounded-xl w-full" />
        </div>
        <div className="h-80 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 animate-pulse space-y-4">
          <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/4" />
          <div className="h-full bg-slate-100 dark:bg-slate-700/50 rounded-xl w-full" />
        </div>
      </div>
    </div>
  );
};
