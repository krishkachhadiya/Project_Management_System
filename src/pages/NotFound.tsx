import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex flex-col items-center justify-center p-6 text-center transition-colors duration-300 animate-fade-in">
      <div className="max-w-md w-full space-y-6">
        {/* Animated Compass Icon */}
        <div className="mx-auto w-24 h-24 rounded-3xl bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-xl shadow-indigo-600/5 animate-pulse">
          <Compass className="w-12 h-12" />
        </div>

        <div className="space-y-2">
          <h1 className="text-6xl font-black tracking-tighter text-indigo-600 dark:text-indigo-400 font-mono">
            404
          </h1>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
            Resource Out of Bounds
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed max-w-xs mx-auto">
            The path index or API controller route you are navigating is either restricted, missing, or moved to another domain segment.
          </p>
        </div>

        <div className="pt-2">
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
