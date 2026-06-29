import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import api from '../services/api';
import { User, Mail, ShieldAlert, Key, Edit, Save, Lock } from 'lucide-react';

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { success, error } = useToast();

  // Profile Edit States
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [isEditing, setIsEditing] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  // Change Password States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Profile update handler
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      error('Full Name and Email fields are required');
      return;
    }

    try {
      setProfileLoading(true);
      const res = await api.put('/auth/profile', { name, email });
      if (res.data?.success) {
        updateUser(res.data.user);
        success('Collaborator profile successfully updated!');
        setIsEditing(false);
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed updating profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  // Password modify handler
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      error('Please fill in all security fields.');
      return;
    }
    if (newPassword.length < 6) {
      error('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      error('Confirm password does not match new password.');
      return;
    }

    try {
      setPasswordLoading(true);
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      if (res.data?.success) {
        success('Your security password has been updated!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to change password. Double check current credentials.');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
          Account Settings
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Edit collaborator details, view credentials, and maintain security configurations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card Summary */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-850 flex flex-col items-center justify-between text-center relative overflow-hidden">
          {/* Top banner styling */}
          <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-r from-indigo-500 to-indigo-600 dark:from-indigo-600 dark:to-indigo-700" />
          
          <div className="relative mt-10 flex flex-col items-center z-10">
            {/* User Initial Badge */}
            <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-slate-900 border-4 border-white dark:border-slate-800 text-indigo-600 font-extrabold text-2xl flex items-center justify-center shadow-md">
              {user?.name.split(' ').map((n) => n[0]).join('')}
            </div>
            
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 mt-4">
              {user?.name}
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-1">
              {user?.email}
            </p>

            {/* Badge role */}
            <div className="mt-4 flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-500 dark:text-slate-400 border border-slate-150 dark:border-slate-700">
              <ShieldAlert className="w-4 h-4 text-indigo-500 shrink-0" />
              Authorized {user?.role} Account
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-700/60 w-full text-left space-y-3.5 text-xs text-slate-500">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-400 uppercase tracking-widest text-[9px]">Scope Domain</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">Global Collaborative SaaS</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-400 uppercase tracking-widest text-[9px]">Server status</span>
              <span className="font-bold text-emerald-500 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
                Active Node Online
              </span>
            </div>
          </div>
        </div>

        {/* Edit profile detail Form */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-850 lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700/50 pb-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Collaborator Metadata
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Maintain public name indices and email coordinates.
              </p>
            </div>
            <button
              onClick={() => {
                if (isEditing) {
                  // Reset fields
                  setName(user?.name || '');
                  setEmail(user?.email || '');
                }
                setIsEditing(!isEditing);
              }}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Edit className="w-3.5 h-3.5" />
              {isEditing ? 'Discard' : 'Edit Info'}
            </button>
          </div>

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    disabled={!isEditing}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/35 text-xs outline-none focus:border-indigo-500 disabled:opacity-55 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 transition-all"
                  />
                </div>
              </div>

              {/* Email coordinates */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    disabled={!isEditing}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/35 text-xs outline-none focus:border-indigo-500 disabled:opacity-55 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 transition-all"
                  />
                </div>
              </div>

            </div>

            {isEditing && (
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold rounded-xl shadow shadow-indigo-600/20 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {profileLoading ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      Save Modifications
                    </>
                  )}
                </button>
              </div>
            )}
          </form>

          {/* Change password section */}
          <div className="border-t border-slate-100 dark:border-slate-700/50 pt-5 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Key className="w-4 h-4 text-indigo-500" />
                Change Password
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Replace your existing system entry phrase.
              </p>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Current password */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Password</span>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/35 text-xs outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                    />
                  </div>
                </div>

                {/* New password */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">New Password</span>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      placeholder="Min 6 chars"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/35 text-xs outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                    />
                  </div>
                </div>

                {/* Confirm password */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Confirm New Password</span>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      placeholder="Min 6 chars"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/35 text-xs outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                    />
                  </div>
                </div>

              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold rounded-xl shadow shadow-indigo-600/20 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {passwordLoading ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Key className="w-3.5 h-3.5" />
                      Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Profile;
