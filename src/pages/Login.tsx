import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Mail, Lock, LogIn, Shield, Users, CircleDot } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      error('Please enter both email and password.');
      return;
    }

    try {
      setLoading(true);
      await login(email, password);
      success('Logged in successfully! Welcome back.');
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to sign in. Please verify credentials.';
      error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Quick fill helper
  const handleQuickFill = (emailValue: string) => {
    setEmail(emailValue);
    setPassword('password');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex flex-col items-center justify-center p-4 transition-colors duration-300">
      <div className="w-full max-w-md">
        
        {/* Top Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30 text-white mb-3">
            <CircleDot className="w-8 h-8" />
          </div>
          <h1 className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
            PlanVibe Pro
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Enterprise Project Management Framework
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800/80 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Welcome Back</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter details below to manage your digital workspaces.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@pms.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none text-sm transition-all"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none text-sm transition-all"
                  required
                />
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/35 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Sign In
                </>
              )}
            </button>
          </form>

          {/* Register Link */}
          <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-2">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
              Create one now
            </Link>
          </p>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-100 dark:border-slate-700"></div>
            <span className="flex-shrink mx-4 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              Quick testing profiles
            </span>
            <div className="flex-grow border-t border-slate-100 dark:border-slate-700"></div>
          </div>

          {/* Quick-Fill buttons */}
          <div className="grid grid-cols-2 gap-3.5">
            <button
              onClick={() => handleQuickFill('admin@pms.com')}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-indigo-100 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-800 text-left transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4 text-indigo-500 shrink-0" />
              <div className="overflow-hidden">
                <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">Sarah Connor</p>
                <p className="text-[9px] text-indigo-500 font-semibold uppercase">Admin Profile</p>
              </div>
            </button>

            <button
              onClick={() => handleQuickFill('member@pms.com')}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-emerald-100 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-slate-800 text-left transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="overflow-hidden">
                <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">John Doe</p>
                <p className="text-[9px] text-emerald-500 font-semibold uppercase">Member Profile</p>
              </div>
            </button>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 mt-6">
          © 2026 PlanVibe Pro. Clean Architecture compliant. Built with React + TypeScript.
        </p>
      </div>
    </div>
  );
};

export default Login;
