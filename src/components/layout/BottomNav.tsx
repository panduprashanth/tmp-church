import React from 'react';
import {
  Home,
  Tv,
  HeartHandshake,
  Calendar,
  UserCheck,
  Shield,
} from 'lucide-react';
import { UserRole } from '../../types';

export type ActiveTab =
  | 'dashboard'
  | 'live'
  | 'meetings'
  | 'directory'
  | 'prayers'
  | 'events'
  | 'admin'
  | 'pastor'
  | 'appointments';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  userRole?: UserRole;
  isLiveActive?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  userRole = 'member',
  isLiveActive = true,
}) => {
  const isAdmin = userRole === 'admin';

  const navItems = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Home',
      icon: Home,
    },
    {
      id: 'live' as ActiveTab,
      label: 'Live',
      icon: Tv,
      badge: isLiveActive ? 'LIVE' : undefined,
    },
    {
      id: 'prayers' as ActiveTab,
      label: 'Prayer',
      icon: HeartHandshake,
    },
    {
      id: 'events' as ActiveTab,
      label: 'Events',
      icon: Calendar,
    },
    {
      id: 'appointments' as ActiveTab,
      label: 'Appointment',
      icon: Calendar,
    },
    {
      id: 'pastor' as ActiveTab,
      label: 'Pastor',
      icon: UserCheck,
    },
    ...(isAdmin
      ? [
          {
            id: 'admin' as ActiveTab,
            label: 'Admin',
            icon: Shield,
          },
        ]
      : []),
  ];

  return (
    <nav
      className="sticky bottom-0 left-0 right-0 w-full z-40 bg-slate-900/95 dark:bg-slate-950/98 backdrop-blur-xl border-t border-slate-800/80 px-1 sm:px-2 pt-1.5 text-slate-300 shadow-2xl transition-all shrink-0 safe-bottom-pb"
      style={{
        paddingBottom:
          'max(8px, calc(env(safe-area-inset-bottom, 0px) + 4px))',
      }}
    >
      <div className="flex items-center justify-around w-full max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onChangeTab(item.id)}
              className="relative flex flex-col items-center justify-center py-1 px-2 rounded-2xl transition-all duration-200 min-w-[56px] min-h-[48px] active:scale-95"
              id={`nav-item-${item.id}`}
              aria-label={item.label}
            >
              <div
                className={`relative flex items-center justify-center px-4 py-1 rounded-full transition-all duration-200 ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? 'text-slate-950 stroke-[2.5]' : ''
                  }`}
                />

                {item.badge && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[8px] font-extrabold uppercase animate-pulse shadow-sm whitespace-nowrap">
                    {item.badge}
                  </span>
                )}
              </div>

              <span
                className={`text-[10px] mt-1 tracking-tight truncate w-full text-center ${
                  isActive
                    ? 'text-amber-400 font-extrabold'
                    : 'text-slate-400 font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};