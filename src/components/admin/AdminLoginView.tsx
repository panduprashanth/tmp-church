import React, { useState } from 'react';
import { Shield, AlertCircle, ArrowRight, UserCheck, KeyRound } from 'lucide-react';
import { User } from '../../types';
import { FirebaseStorageService } from '../../services/firebaseService';

interface AdminLoginViewProps {
  onLoginSuccess: (adminUser: User) => void;
  onCancel?: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess, onCancel }) => {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAdminGoogleLogin = async () => {
    setError('');
    setIsLoading(true);

    try {
      const user = await FirebaseStorageService.signInWithGoogle();
      
      // Check if user role from Firestore is admin or pastor
      if (user.role === 'admin' || user.role === 'pastor') {
        onLoginSuccess(user);
      } else {
        setError(`Access Denied. Signed in as ${user.email}, but your assigned role in Firestore is '${user.role}'. An Administrator must update your role in the Users collection to 'admin' or 'pastor'.`);
      }
    } catch (err: any) {
      console.error('Admin Google Login error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup closed before completion.');
      } else {
        setError(err.message || 'Failed to authenticate with Google.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto py-8 px-4 animate-fade-in text-slate-100">
      <div className="relative bg-slate-900 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden backdrop-blur-xl">
        {/* Background glow accents */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-44 h-44 rounded-full bg-purple-600/10 blur-3xl pointer-events-none"></div>

        {/* Top Header */}
        <div className="text-center relative z-10 mb-6">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-400/40 shadow-inner mb-3">
            <Shield className="w-8 h-8 text-amber-400" />
          </div>

          <div className="flex items-center justify-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
              Restricted Admin & Pastor Portal
            </span>
          </div>

          <h2 className="text-xl font-extrabold text-white tracking-tight">
            Admin & Pastor Sign In
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Tejomahima Prathyakshatha Ministries Management Control
          </p>
        </div>

        {/* Information Box */}
        <div className="mb-6 p-3.5 rounded-2xl bg-slate-800/80 border border-amber-500/20 space-y-2 text-xs">
          <p className="font-bold text-amber-300 text-[11px] flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            Firestore Role Authentication
          </p>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Sign in with your Google account. Your administrative permissions are verified against the <code className="text-amber-300 bg-slate-950 px-1 py-0.5 rounded">users</code> collection in Cloud Firestore.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2 animate-shake">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        {/* Google Authentication */}
        <div className="space-y-4 relative z-10">
          <button
            type="button"
            onClick={handleAdminGoogleLogin}
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-xl flex items-center justify-center gap-3 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 border border-slate-200"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                <span>Verifying Admin Credentials...</span>
              </div>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span className="text-sm">Sign in as Admin with Google</span>
              </>
            )}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors text-center"
            >
              Cancel & Return to App
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
