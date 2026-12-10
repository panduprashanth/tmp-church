import React, { useState } from 'react';
import { X, Lock, AlertCircle } from 'lucide-react';
import { User } from '../../types';
import { FirebaseStorageService } from '../../services/firebaseService';
import { CHURCH_LOGO } from '../../assets/images';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
  customMessage?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess, customMessage }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setIsLoading(false);
    setError('');
    onClose();
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsLoading(true);
    try {
      const user = await FirebaseStorageService.signInWithGoogle();
      handleClose();
      onLoginSuccess(user);
    } catch (err: any) {
      if (
        err.code === 'auth/popup-closed-by-user' ||
        err.code === 'auth/cancelled-popup-request' ||
        err.message?.includes('popup-closed-by-user') ||
        err.message?.includes('closed before completing')
      ) {
        setError('Sign-In popup was closed. Please try again.');
      } else if (err.code === 'auth/popup-blocked' || err.message?.includes('popup')) {
        setError('Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.');
      } else {
        console.error('Google Auth Failed:', err);
        setError(err.message || 'Failed to sign in with Google. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/80 backdrop-blur-md animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="relative w-full max-w-[400px] bg-slate-900 border border-amber-500/30 rounded-3xl p-6 shadow-2xl text-slate-100 overflow-hidden">
        {/* Background glow accents */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-44 h-44 rounded-full bg-blue-600/10 blur-3xl pointer-events-none"></div>

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors z-20 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Branding */}
        <div className="text-center mb-5 relative z-10">
          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-amber-400 shadow-xl shadow-amber-500/30 mx-auto mb-3 bg-slate-950 flex items-center justify-center">
            <img 
              src={CHURCH_LOGO} 
              alt="తేజోమహిమ ప్రత్యక్షత Logo" 
              className="w-full h-full object-contain p-0.5 rounded-full" 
            />
          </div>
          <h2 className="text-lg font-black text-amber-100 flex flex-col items-center">
            <span>TMP CHURCH</span>
            <span className="text-xs text-amber-300/90 font-normal">తేజోమహిమ ప్రత్యక్షత</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sign in with Google to access church broadcasts, dashboards, and prayer requests
          </p>
        </div>

        {/* Custom Auth Message Banner */}
        {typeof customMessage === 'string' && customMessage.trim() !== '' && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-500/20 border-2 border-amber-500/50 text-amber-200 text-xs font-bold flex items-start gap-2.5 shadow-lg relative z-10">
            <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">{customMessage}</div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5 animate-shake relative z-10">
            <AlertCircle className="w-4.5 h-4.5 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        {/* Google Sign In Button */}
        <div className="space-y-3 relative z-10">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-xl flex items-center justify-center gap-3 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 border border-slate-200 cursor-pointer"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                <span>Connecting...</span>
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
                <span className="text-sm font-semibold">Sign in with Google</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-5 pt-3 border-t border-slate-800 text-center relative z-10">
          <p className="text-[10px] text-slate-400">
            TMP CHURCH • Secure Google Authentication
          </p>
        </div>
      </div>
    </div>
  );
};

