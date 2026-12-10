import React, { useState } from 'react';
import { Bell, Church, Laptop, Moon, Shield, Smartphone, Sun, UserCheck, LogOut, ChevronDown } from 'lucide-react';
import { User, UserRole } from '../../types';
import { StorageService } from '../../services/storage';
import { FirebaseStorageService } from '../../services/firebaseService';
import { CHURCH_LOGO } from '../../assets/images';

interface NavbarProps {
  currentUser: User | null;
  onOpenAuth: (msg?: string) => void;
  onOpenNotifications: () => void;
  onOpenAdminPortal?: () => void;
  unreadNotifCount: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onRoleChange: (role: UserRole) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onOpenAuth,
  onOpenNotifications,
  onOpenAdminPortal,
  unreadNotifCount,
  theme,
  onToggleTheme,
  onRoleChange,
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  return (
    <header 
      className="sticky top-0 z-30 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-amber-500/20 text-white px-3 pb-2.5 shadow-md transition-colors w-full shrink-0"
      style={{
        paddingTop: 'max(12px, calc(env(safe-area-inset-top, 0px) + 10px))'
      }}
    >
      <div className="flex items-center justify-between w-full min-w-0">
        {/* Brand & App Title */}
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-amber-400 bg-slate-950 shadow-lg shadow-amber-500/30 flex-shrink-0 flex items-center justify-center">
            <img 
              src={CHURCH_LOGO} 
              alt="తేజోమహిమ ప్రత్యక్షత Logo" 
              className="w-full h-full object-contain p-0.5 rounded-full hover:scale-105 transition-transform duration-300" 
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-black text-lg tracking-tight text-amber-100 flex items-center gap-1.5">
              <span>TMP CHURCH</span>
            </h1>
            <p className="text-[10px] text-amber-300/80 -mt-0.5 font-medium tracking-wide">Faith • Hope • Community</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-1 sm:space-x-2 shrink-0">
          {/* Pastor Management Button - ONLY shown when logged in as Pastor */}
          {currentUser?.role === 'pastor' && onOpenAdminPortal && (
            <button
              onClick={onOpenAdminPortal}
              title="Pastor Management Center"
              className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-500/20 to-amber-600/10 hover:from-purple-500/30 text-amber-300 border border-purple-500/40 flex items-center gap-1.5 text-xs font-bold transition-all shadow-sm"
              id="btn-pastor-portal"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xs:inline">Pastor Tools</span>
            </button>
          )}

          {/* Notifications Bell */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-700"
            id="btn-notif-bell"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[10px] font-bold flex items-center justify-center text-white animate-pulse">
                {unreadNotifCount}
              </span>
            )}
          </button>

          {/* User Account & Profile */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center space-x-1.5 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/30 text-xs font-medium text-slate-200"
                id="btn-user-role-dropdown"
              >
                <img
                  src={currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300'}
                  alt={currentUser.name}
                  className="w-6 h-6 rounded-full object-cover border border-amber-400/50"
                />
                <span className="capitalize font-semibold text-amber-300 hidden sm:inline">
                  {currentUser.role}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* Account Dropdown */}
              {showRoleMenu && (
                <>
                  {/* Backdrop overlay to close when clicking outside */}
                  <div 
                    className="fixed inset-0 z-40 bg-black/20" 
                    onClick={() => setShowRoleMenu(false)} 
                  />
                  
                  <div className="absolute right-0 mt-2 w-60 bg-slate-900 border border-amber-500/50 rounded-xl shadow-2xl py-2 z-50 text-slate-100 text-xs ring-1 ring-black/50 divide-y divide-slate-800">
                    <div className="px-3 py-2 bg-slate-900">
                      <p className="font-bold text-amber-200 truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                      <span className="mt-1 inline-block px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-extrabold uppercase tracking-wider">
                        Role: {currentUser.role}
                      </span>
                    </div>

                    {currentUser.role === 'admin' && (
                      <div className="py-1 bg-slate-900">
                        <button
                          onClick={() => {
                            setShowRoleMenu(false);
                            if (onOpenAdminPortal) onOpenAdminPortal();
                          }}
                          className="w-full text-left px-3 py-2 font-bold text-amber-300 hover:bg-slate-800 flex items-center gap-2 transition-colors"
                        >
                          <Shield className="w-4 h-4 text-amber-400" />
                          Admin Control Panel
                        </button>
                      </div>
                    )}

                    {currentUser.role === 'pastor' && (
                      <div className="py-1 bg-slate-900">
                        <button
                          onClick={() => {
                            setShowRoleMenu(false);
                            if (onOpenAdminPortal) onOpenAdminPortal();
                          }}
                          className="w-full text-left px-3 py-2 font-bold text-amber-300 hover:bg-slate-800 flex items-center gap-2 transition-colors"
                        >
                          <UserCheck className="w-4 h-4 text-amber-400" />
                          Pastor Management Tools
                        </button>
                      </div>
                    )}

                    <div className="py-1 bg-slate-900">
                      <button
                        onClick={async () => {
                          await FirebaseStorageService.signOutUser();
                          StorageService.setCurrentUser(null);
                          setShowRoleMenu(false);
                          onOpenAuth();
                        }}
                        className="w-full text-left px-3 py-2 text-rose-400 hover:bg-slate-800 font-semibold flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out / Switch Account
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              onClick={() => onOpenAuth()}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs shadow-md transition-colors"
              id="btn-login-nav"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
