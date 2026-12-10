import React, { useState, useEffect } from 'react';
import { Navbar } from './components/layout/Navbar';
import { BottomNav, ActiveTab } from './components/layout/BottomNav';
import { MobileContainer } from './components/layout/MobileContainer';
import { DashboardView } from './components/dashboard/DashboardView';
import { LiveServicesView } from './components/live/LiveServicesView';
import { MeetingsView } from './components/meetings/MeetingsView';
import { MemberDirectoryView } from './components/directory/MemberDirectoryView';
import { PrayerRequestsView } from './components/prayer/PrayerRequestsView';
import { EventsView } from './components/events/EventsView';
import { AdminPanelView } from './components/admin/AdminPanelView';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { PastorProfileView } from './components/pastor/PastorProfileView';
import { AppointmentView } from './components/appointments/AppointmentView';
import { AuthModal } from './components/auth/AuthModal';
import { NotificationsDrawer } from './components/notifications/NotificationsDrawer';
import { SubmitPrayerModal } from './components/prayer/SubmitPrayerModal';
import { SplashScreen } from './components/splash/SplashScreen';

import { StorageService } from './services/storage';
import { FirebaseStorageService } from './services/firebaseService';
import { auth, onAuthStateChanged } from './services/firebase';
import {
  Announcement,
  AppNotification,
  ChurchEvent,
  Meeting,
  PrayerRequest,
  Sermon,
  User,
  UserRole,
} from './types';
import { initGlobalHapticFeedback, triggerHaptic } from './utils/haptics';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(
    StorageService.getCurrentUser()
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(
    StorageService.getTheme()
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // App Data State connected to Firebase Firestore
  const [users, setUsers] = useState<User[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [prayerRequests, setPrayerRequests] = useState<PrayerRequest[]>([]);
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authCustomMessage, setAuthCustomMessage] = useState<string>('');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isSubmitPrayerOpen, setIsSubmitPrayerOpen] = useState(false);

  const handleOpenAuthWithMessage = (msg?: any) => {
    setAuthCustomMessage(typeof msg === 'string' ? msg : '');
    setIsAuthOpen(true);
  };

  // Real-time Firebase Firestore Subscriptions for static collections
  useEffect(() => {
    const unsubUsers = FirebaseStorageService.subscribeUsers((data) =>
      setUsers(data)
    );

    const unsubAnnouncements =
      FirebaseStorageService.subscribeAnnouncements((data) =>
        setAnnouncements(data)
      );

    const unsubSermons = FirebaseStorageService.subscribeSermons((data) =>
      setSermons(data)
    );

    const unsubMeetings = FirebaseStorageService.subscribeMeetings((data) =>
      setMeetings(data)
    );

    const unsubPrayers =
      FirebaseStorageService.subscribePrayerRequests(
        (data) => setPrayerRequests(data),
        currentUser
      );

    const unsubEvents = FirebaseStorageService.subscribeEvents((data) =>
      setEvents(data)
    );

    return () => {
      unsubUsers();
      unsubAnnouncements();
      unsubSermons();
      unsubMeetings();
      unsubPrayers();
      unsubEvents();
    };
  }, [currentUser]);

  // Real-time Notifications Subscription filtered by role/user
  useEffect(() => {
    const unsubNotifs = FirebaseStorageService.subscribeNotifications(
      (data) => setNotifications(data),
      currentUser
    );

    return () => unsubNotifs();
  }, [currentUser]);

  // Firebase Auth Observer: Read role from Firestore users collection
  // on auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const userObj =
            await FirebaseStorageService.syncFirebaseUserToFirestore(fbUser);

          setCurrentUser(userObj);
          StorageService.setCurrentUser(userObj);
        } catch (err) {
          console.error(
            'Error syncing auth state with Firestore:',
            err
          );
        }
      } else {
        setCurrentUser(null);
        StorageService.setCurrentUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Handle Google Redirect Result on Native Platforms
  useEffect(() => {
    const checkRedirect = async () => {
      const isNative =
        typeof window !== 'undefined' &&
        (window as any).Capacitor?.isNativePlatform();

      if (!isNative) return;

      console.log(
        '[App] Native platform detected. Checking for Google Auth redirect result...'
      );

      try {
        await auth.authStateReady();

        console.log(
          '[App] Auth state is ready, fetching redirect result...'
        );

        const user =
          await FirebaseStorageService.handleRedirectResult();

        if (user) {
          console.log(
            '[App] Google Auth redirect successful, logging in user:',
            user.email
          );

          handleUserLoginSuccess(user);
        } else {
          console.log(
            '[App] No Google Auth redirect result found in this session.'
          );
        }
      } catch (err) {
        console.error(
          '[App] Error during Google Auth redirect check:',
          err
        );
      }
    };

    const timer = setTimeout(checkRedirect, 2000);

    return () => clearTimeout(timer);
  }, []);

  const handleUserLoginSuccess = (user: User) => {
    setCurrentUser(user);
    StorageService.setCurrentUser(user);
    setIsAuthOpen(false);
    setAuthCustomMessage('');
    handleRefreshData();

    // After Google login:
    // Admin → Admin Dashboard
    // Pastor → Pastor Dashboard
    // Member → Member Dashboard
    if (user.role === 'admin') {
      setActiveTab('admin');
    } else if (user.role === 'pastor') {
      setActiveTab('pastor');
    } else {
      setActiveTab('dashboard');
    }
  };

  // Initialize global haptic vibration feedback
  useEffect(() => {
    const cleanup = initGlobalHapticFeedback();
    return cleanup;
  }, []);

  // Clear legacy local storage keys containing outdated names
  useEffect(() => {
    try {
      const keysToRemove: string[] = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key) {
          const val = localStorage.getItem(key) || '';

          if (
            key.startsWith('grace_church_') ||
            key.startsWith('tejomahima_v1_') ||
            key.startsWith('tejomahima_v2_') ||
            key.startsWith('tejomahima_v3_') ||
            val.includes('John Mark') ||
            val.includes('Senior Pastor') ||
            val.includes('Lead Pastor') ||
            val.includes('Associate Pastor')
          ) {
            keysToRemove.push(key);
          }
        }
      }

      if (keysToRemove.length > 0) {
        keysToRemove.forEach((k) => localStorage.removeItem(k));
        handleRefreshData();
      }
    } catch (e) {
      console.error('Error clearing legacy storage:', e);
    }
  }, []);

  // Sync theme class to HTML root
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    StorageService.setTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleRefreshData = async () => {
    setCurrentUser(StorageService.getCurrentUser());

    try {
      const prayers =
        await FirebaseStorageService.getPrayerRequests(StorageService.getCurrentUser());

      if (prayers) setPrayerRequests(prayers);

      const usrs = await FirebaseStorageService.getUsers();

      if (usrs && usrs.length > 0) {
        setUsers(usrs);
      }

      const ann =
        await FirebaseStorageService.getAnnouncements();

      if (ann && ann.length > 0) {
        setAnnouncements(ann);
      }

      const srm =
        await FirebaseStorageService.getSermons();

      if (srm && srm.length > 0) {
        setSermons(srm);
      }

      const mtg =
        await FirebaseStorageService.getMeetings();

      if (mtg && mtg.length > 0) {
        setMeetings(mtg);
      }

      const evt =
        await FirebaseStorageService.getEvents();

      if (evt && evt.length > 0) {
        setEvents(evt);
      }

      const ntf =
        await FirebaseStorageService.getNotifications(
          currentUser
        );

      if (ntf && ntf.length > 0) {
        setNotifications(ntf);
      }
    } catch (err) {
      console.warn(
        'Error refreshing Firestore data:',
        err
      );
    }
  };

  const handleRoleChange = (role: UserRole) => {
    if (currentUser) {
      StorageService.updateUserRole(
        currentUser.id,
        role
      );

      handleRefreshData();
    }
  };

  const unreadNotifCount = notifications.filter(
    (n) => !n.isRead
  ).length;

  const handleTabChange = (tab: ActiveTab) => {
    triggerHaptic('selection');
    setActiveTab(tab);
  };

  const handleOpenPrayerModal = () => {
    if (!currentUser) {
      handleOpenAuthWithMessage(
        'Please sign in with Google to submit prayer requests.'
      );
    } else {
      setIsSubmitPrayerOpen(true);
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors ${
        theme === 'dark'
          ? 'bg-slate-950 text-slate-100'
          : 'bg-slate-100 text-slate-900'
      }`}
    >
      <MobileContainer>
        {showSplash && (
          <SplashScreen
            duration={7000}
            onFinish={() => setShowSplash(false)}
          />
        )}

        <div className="flex flex-col h-full w-full relative overflow-hidden bg-slate-900 dark:bg-slate-950">
          <Navbar
            currentUser={currentUser}
            onOpenAuth={(msg) =>
              handleOpenAuthWithMessage(msg)
            }
            onOpenNotifications={() =>
              setIsNotifOpen(true)
            }
            unreadNotifCount={unreadNotifCount}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onRoleChange={handleRoleChange}
            onOpenAdminPortal={() =>
              handleTabChange('admin')
            }
          />

          <main className="flex-1 overflow-y-auto overflow-x-hidden p-0 scrollbar-none pb-2">

            {activeTab === 'dashboard' && (
              <DashboardView
                announcements={announcements}
                upcomingEvents={events}
                meetings={meetings}
                latestSermon={sermons[0]}
                currentUser={currentUser}
                onChangeTab={handleTabChange}
                onOpenPrayerModal={handleOpenPrayerModal}
                onRefresh={handleRefreshData}
              />
            )}

            {activeTab === 'live' && (
              <LiveServicesView
                sermons={sermons}
                currentUser={currentUser}
                onRefresh={handleRefreshData}
              />
            )}

            {activeTab === 'pastor' && (
              <PastorProfileView
                sermons={sermons}
                currentUser={currentUser}
                onOpenPrayerModal={handleOpenPrayerModal}
                onChangeTab={handleTabChange}
                onRefresh={handleRefreshData}
              />
            )}

            {activeTab === 'meetings' && (
              <MeetingsView
                meetings={meetings}
                currentUser={currentUser}
                onOpenCreateMeeting={() =>
                  handleTabChange('admin')
                }
                onRefresh={handleRefreshData}
                onOpenAuth={(msg) =>
                  handleOpenAuthWithMessage(
                    typeof msg === 'string'
                      ? msg
                      : 'Please sign in with Google to join the fellowship meeting.'
                  )
                }
              />
            )}

            {activeTab === 'directory' && (
              <MemberDirectoryView
                users={users}
                currentUser={currentUser}
                onRefresh={handleRefreshData}
                onChangeTab={handleTabChange}
                onOpenAuth={(msg) =>
                  handleOpenAuthWithMessage(
                    typeof msg === 'string'
                      ? msg
                      : 'Please sign in to access member resources.'
                  )
                }
              />
            )}

            {activeTab === 'prayers' && (
              <PrayerRequestsView
                prayerRequests={prayerRequests}
                currentUser={currentUser}
                onRefresh={handleRefreshData}
                onOpenSubmitModal={handleOpenPrayerModal}
                onOpenAuth={(msg) =>
                  handleOpenAuthWithMessage(
                    typeof msg === 'string'
                      ? msg
                      : 'Please sign in with Google to submit prayer requests.'
                  )
                }
              />
            )}

            {activeTab === 'events' && (
              <EventsView
                events={events}
                currentUser={currentUser}
                onRefresh={handleRefreshData}
                onOpenCreateEvent={() =>
                  handleTabChange('admin')
                }
              />
            )}

            {/* ================= APPOINTMENTS ================= */}

            {activeTab === 'appointments' && (
              <AppointmentView
                currentUser={currentUser}
                onBack={() =>
                  handleTabChange('dashboard')
                }
              />
            )}

            {/* ================= ADMIN ================= */}

            {activeTab === 'admin' && (
              currentUser &&
              currentUser.role === 'admin' ? (
                <AdminPanelView
                  currentUser={currentUser}
                  users={users}
                  announcements={announcements}
                  meetings={meetings}
                  sermons={sermons}
                  events={events}
                  prayerRequests={prayerRequests}
                  notifications={notifications}
                  onRefresh={handleRefreshData}
                />
              ) : (
                <AdminLoginView
                  onLoginSuccess={
                    handleUserLoginSuccess
                  }
                  onCancel={() =>
                    handleTabChange('dashboard')
                  }
                />
              )
            )}

          </main>

          <BottomNav
            activeTab={activeTab}
            onChangeTab={handleTabChange}
            userRole={currentUser?.role}
            isLiveActive={sermons.some(
              (s) => s.isLive
            )}
          />
        </div>
      </MobileContainer>

      {/* ================= MODALS ================= */}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthCustomMessage('');
        }}
        onLoginSuccess={handleUserLoginSuccess}
        customMessage={authCustomMessage}
      />

      <NotificationsDrawer
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        onRefresh={handleRefreshData}
        onNotificationClick={(notif) => {
          if (notif.linkTab) {
            setActiveTab(notif.linkTab);
          }
        }}
      />

      <SubmitPrayerModal
        isOpen={isSubmitPrayerOpen}
        onClose={() =>
          setIsSubmitPrayerOpen(false)
        }
        currentUser={currentUser}
        onSubmitted={handleRefreshData}
      />
    </div>
  );
}

