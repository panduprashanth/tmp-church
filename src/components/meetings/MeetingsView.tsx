import React, { useState, useEffect, useRef } from 'react';
import { Video, Camera, ExternalLink, Copy, Check, Shield, X, Lock, KeyRound, User as UserIcon, AlertCircle, Maximize2, Minimize2, PhoneOff } from 'lucide-react';
import { User } from '../../types';
import { CHURCH_LOGO } from '../../assets/images';
import { StorageService } from '../../services/storage';
import { FirebaseStorageService } from '../../services/firebaseService';
import { PERMANENT_MEETING_URL, PERMANENT_ROOM_NAME, DEFAULT_ROOM_NAME as FREE_JITSI_ROOM_NAME, getJitsiMeetingUrl } from '../../services/freeJitsiService';
import { Capacitor, registerPlugin } from '@capacitor/core';

interface JitsiMeetPlugin {
  joinMeeting(options: {
    room: string;
    displayName: string;
  }): Promise<void>;
}

const JitsiMeet = registerPlugin<JitsiMeetPlugin>('JitsiMeet');

declare global {
  interface Window {
    JitsiMeetExternalAPI?: any;
  }
}

interface MeetingsViewProps {
  meetings?: any[];
  currentUser: User | null;
  onOpenCreateMeeting?: () => void;
  onRefresh?: () => void;
  onOpenAuth?: (msg?: string) => void;
}

export { PERMANENT_MEETING_URL, PERMANENT_ROOM_NAME };

export const MeetingsView: React.FC<MeetingsViewProps> = ({ currentUser, onOpenAuth }) => {
  const [isJoined, setIsJoined] = useState(false);
  const [isExpandedFullscreen, setIsExpandedFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');

  // Form states
  const [memberName, setMemberName] = useState(currentUser?.name || '');
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [joinedName, setJoinedName] = useState('');
  
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<any>(null);
  const iframeLoadCountRef = useRef(0);

  useEffect(() => {
    if (currentUser?.name) {
      setMemberName(currentUser.name);
    }
  }, [currentUser]);

  // Subscribed PIN
  const [currentPin, setCurrentPin] = useState<string>('7777');

  useEffect(() => {
    const unsubscribe = StorageService.subscribeMeetingPin((pin) => {
      if (pin) setCurrentPin(pin);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isJoined) {
      if (apiRef.current) {
        try {
          apiRef.current.dispose();
        } catch {
          // ignore
        }
        apiRef.current = null;
      }
      iframeLoadCountRef.current = 0;
      return;
    }

    // Handle iframe message events
    const handleMessage = (event: MessageEvent) => {
      try {
        let data = event.data;
        if (typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch {
            // raw string
          }
        }

        const eventName =
          data?.name ||
          data?.type ||
          data?.event ||
          data?.postMessageData?.eventName ||
          (typeof data === 'string' ? data : '');

        const isHangup =
          eventName === 'readyToClose' ||
          eventName === 'video-conference-left' ||
          eventName === 'conference-left' ||
          (typeof data === 'string' &&
            (data.includes('readyToClose') ||
              data.includes('conference-left') ||
              data.includes('video-conference-left')));

        if (isHangup) {
          setIsJoined(false);
          setIsExpandedFullscreen(false);
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
        }
      } catch {
        // ignore
      }
    };

    const handleUnload = () => {
      if (apiRef.current) {
        try {
          apiRef.current.dispose();
        } catch {
          // ignore
        }
        apiRef.current = null;
      }
      setIsJoined(false);
      setIsExpandedFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      if (apiRef.current) {
        try {
          apiRef.current.dispose();
        } catch {
          // ignore
        }
        apiRef.current = null;
      }
      setIsExpandedFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [isJoined, joinedName, currentUser]);

  const handleCopyLink = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const urlToCopy = getJitsiMeetingUrl(
      FREE_JITSI_ROOM_NAME,
      joinedName || currentUser?.name || 'Church Member'
    );

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(urlToCopy)
        .then(() => {
          setCopiedLink(true);
          setTimeout(() => setCopiedLink(false), 3000);
        })
        .catch(() => {
          fallbackCopy(urlToCopy);
        });
    } else {
      fallbackCopy(urlToCopy);
    }
  };

  const fallbackCopy = (text: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      textArea.remove();
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    } catch (err) {
      console.error('Failed to copy meeting link', err);
    }
  };

  const handleOpenJoinForm = async () => {
    if (!currentUser && onOpenAuth) {
      onOpenAuth("Please sign in with Google to join the fellowship meeting.");
      return;
    }

    setMemberName(currentUser?.name || '');
    setInputPin('');
    setPinError('');
    setShowPinModal(true);
  };

  const handleVerifyAndJoin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    setPinError('');

    if (!memberName.trim()) {
      setPinError('Please enter your full name');
      return;
    }

    if (!inputPin.trim()) {
      setPinError('Please enter the meeting PIN');
      return;
    }

    setIsVerifying(true);

    try {
      const activePin = await StorageService.getMeetingPin();

      if (inputPin.trim() !== activePin.trim()) {
        setPinError('Invalid Meeting PIN');
        return;
      }

      // Record attendance
      await StorageService.recordMeetingAttendance(
        memberName.trim(),
        currentUser?.id,
        currentUser?.role || 'member'
      );

      const nameToUse = memberName.trim();

      setJoinedName(nameToUse);
      setShowPinModal(false);
      setInputPin('');
      setPinError('');

      // ------------------------------------------------------
      // ANDROID / NATIVE APP
      // Open Jitsi directly inside TMP Church Android app.
      // NO Chrome and NO external Jitsi app.
      // ------------------------------------------------------
      if (Capacitor.isNativePlatform()) {
        await JitsiMeet.joinMeeting({
          room: FREE_JITSI_ROOM_NAME,
          displayName: nameToUse,
        });

        return;
      }

      // ------------------------------------------------------
      // WEB / PWA FALLBACK
      // Keep existing browser behaviour for website users.
      // ------------------------------------------------------
      setIsJoined(true);
      setIsExpandedFullscreen(true);

      try {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } catch {
        // Ignore fullscreen errors
      }

    } catch (err: any) {
      console.error('Unable to join fellowship meeting:', err);

      setShowPinModal(true);

      setPinError(
        err?.message || 'Unable to start the fellowship meeting'
      );

    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="w-full px-3 py-4 space-y-6 animate-fade-in text-slate-100 pb-24 overflow-x-hidden max-w-3xl mx-auto">
      {/* Header Banner */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 font-semibold text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Permanent Fellowship Room (PIN Protected)
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Live Video Fellowship
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
          Welcome! Join our permanent online fellowship room for worship, prayer, Bible study, and pastoral guidance.
        </p>
      </div>

      {/* Single Fellowship Card */}
      {!isJoined ? (
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-blue-500/30 shadow-2xl backdrop-blur-md text-center space-y-6">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto">
            <div className="w-full h-full rounded-full bg-slate-950 p-1 border-2 border-amber-400/80 shadow-xl shadow-amber-500/20 overflow-hidden flex items-center justify-center">
              <img
                src={CHURCH_LOGO}
                alt="TMP Ministries Logo"
                className="w-full h-full object-cover rounded-full"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/church_logo.svg';
                }}
              />
            </div>
            <div className="absolute -bottom-1 -right-1 p-2 rounded-full bg-blue-600 border-2 border-slate-900 text-white shadow-md">
              <Video className="w-4 h-4 text-white" />
            </div>
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <h3 className="text-xl sm:text-2xl font-black text-white">
              TMP Ministries Fellowship Meeting
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              All church members, leaders, and pastors use this single permanent video room. Enter your name and meeting PIN to join.
            </p>
          </div>

          {/* Join Fellowship Meeting Button */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={handleOpenJoinForm}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 via-amber-400 to-yellow-500 hover:from-amber-300 hover:via-yellow-200 hover:to-amber-400 text-slate-950 font-black text-base flex items-center justify-center gap-2.5 shadow-xl shadow-amber-500/30 border border-yellow-200/80 transition-all transform hover:scale-105 active:scale-95 relative overflow-hidden group"
              id="btn-join-fellowship-meeting"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
              <Video className="w-5 h-5 text-slate-950 fill-slate-950" />
              <span>TMP Meeting</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-emerald-400" />
              Audio & Video Enabled
            </span>
            <span className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-blue-400" />
              PIN Protected
            </span>
            <span className="flex items-center gap-1 font-mono text-amber-300">
              Room: {FREE_JITSI_ROOM_NAME}
            </span>
          </div>
        </div>
      ) : (
        /* Embedded Permanent Jitsi Meeting Frame */
        <>
          {/* Fullscreen Overlay Mode */}
          {isExpandedFullscreen ? (
            <div className="fixed inset-0 z-[99999] bg-black flex flex-col w-screen h-screen overflow-hidden animate-fade-in">
              {/* Top Bar Controls */}
              <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between text-white shrink-0 z-10 shadow-lg">
                <div className="flex items-center gap-2.5 truncate">
                  <img
                    src={CHURCH_LOGO}
                    alt="TMP Ministries Logo"
                    className="w-7 h-7 rounded-full object-cover border border-amber-400/50 shrink-0"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/church_logo.svg';
                    }}
                  />
                  <div className="truncate">
                    <h3 className="font-black text-sm sm:text-base text-white truncate">TMP Ministries Fellowship Meeting</h3>
                    <p className="text-[11px] text-slate-400 truncate">
                      Connected as: <span className="text-amber-300 font-bold">{joinedName || currentUser?.name || 'Member'}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="hidden sm:flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsExpandedFullscreen(false);
                      if (document.fullscreenElement) {
                        document.exitFullscreen().catch(() => {});
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white font-bold text-xs flex items-center gap-1.5 border border-blue-500/40 transition-colors"
                    title="Exit Fullscreen Mode"
                  >
                    <Minimize2 className="w-4 h-4 text-blue-400" />
                    <span className="hidden sm:inline">Exit Fullscreen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsJoined(false);
                      setIsExpandedFullscreen(false);
                      if (document.fullscreenElement) {
                        document.exitFullscreen().catch(() => {});
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/30 border border-rose-500/50 transition-all active:scale-95"
                    id="btn-leave-meeting-fs"
                    title="End Call and return to Fellowship Room"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>End Call</span>
                  </button>
                </div>
              </div>

              {/* Iframe Viewport Container */}
              <div className="flex-1 w-full h-full relative bg-black">
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950">
                  <div className="text-center px-6 max-w-md">
                    <div className="text-5xl mb-5">ðŸ™</div>
                    <h2 className="text-2xl font-black text-white mb-3">
                      TMP Ministries Fellowship Meeting
                    </h2>
                    <p className="text-slate-300 text-sm mb-6">
                      Join the live fellowship meeting in Jitsi Meet.
                    </p>
                  </div>
                </div>

                {/* Streaming Watermark Logo Overlay */}
                <div className="absolute top-4 left-4 z-20 pointer-events-none flex items-center gap-2.5 bg-slate-950/85 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-amber-500/40 shadow-2xl animate-fade-in">
                  <div className="relative">
                    <img
                      src={CHURCH_LOGO}
                      alt="TMP Ministries Logo"
                      className="w-8 h-8 rounded-full object-cover border border-amber-400/60 shadow-md"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/church_logo.svg';
                      }}
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-slate-950 animate-pulse"></span>
                  </div>
                  <div className="flex flex-col text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">TMP MINISTRIES</span>
                      <span className="px-1.5 py-0.2 rounded bg-rose-600 text-[8px] font-black uppercase tracking-wider text-white">LIVE</span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-200">Fellowship Meeting</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Standard Embedded Frame View */
            <div className="rounded-3xl bg-slate-900 border border-blue-500/50 p-4 shadow-2xl space-y-3 ring-2 ring-blue-500/30">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <img
                    src={CHURCH_LOGO}
                    alt="TMP Ministries Logo"
                    className="w-7 h-7 rounded-full object-cover border border-amber-400/50"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/church_logo.svg';
                    }}
                  />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
                      LIVE FELLOWSHIP CALL
                    </span>
                    <h3 className="font-black text-base text-white">TMP Ministries Fellowship Meeting</h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsExpandedFullscreen(true);
                      const elem = document.documentElement;
                      if (elem.requestFullscreen) {
                        elem.requestFullscreen().catch(() => {});
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white font-bold text-xs flex items-center gap-1.5 border border-blue-500/40 transition-colors"
                    title="Open True Fullscreen View"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>Fullscreen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsJoined(false);
                      setIsExpandedFullscreen(false);
                      if (document.fullscreenElement) {
                        document.exitFullscreen().catch(() => {});
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/30 border border-rose-500/50 transition-all active:scale-95"
                    id="btn-leave-meeting"
                    title="End Call and return to Fellowship Room"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    <span>End Call</span>
                  </button>
                </div>
              </div>

              {/* Embedded iFrame / Jitsi API Container */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-inner min-h-[360px] sm:min-h-[500px]">
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950">
                  <div className="text-center px-6 max-w-md">
                    <div className="text-5xl mb-5">ðŸ™</div>
                    <h2 className="text-2xl font-black text-white mb-3">
                      TMP Ministries Fellowship Meeting
                    </h2>
                    <p className="text-slate-300 text-sm mb-6">
                      Join the live fellowship meeting in Jitsi Meet.
                    </p>
                  </div>
                </div>

                {/* Streaming Watermark Logo Overlay */}
                <div className="absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-2.5 bg-slate-950/85 backdrop-blur-md px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl border border-amber-500/40 shadow-2xl animate-fade-in">
                  <div className="relative">
                    <img
                      src={CHURCH_LOGO}
                      alt="TMP Ministries Logo"
                      className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover border border-amber-400/60 shadow-md"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/church_logo.svg';
                      }}
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-slate-950 animate-pulse"></span>
                  </div>
                  <div className="flex flex-col text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-300">TMP MINISTRIES</span>
                      <span className="px-1.5 py-0.2 rounded bg-rose-600 text-[8px] font-black uppercase tracking-wider text-white">LIVE</span>
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-bold text-slate-200">Fellowship Meeting</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-1 gap-2">
                <span className="flex items-center gap-1 text-slate-300">
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                  Connected as: <strong className="text-amber-300">{joinedName || currentUser?.name || 'Church Member'}</strong>
                </span>

                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="text-amber-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Meeting link copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Link
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsJoined(false);
                      setIsExpandedFullscreen(false);
                      if (document.fullscreenElement) {
                        document.exitFullscreen().catch(() => {});
                      }
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-1 transition-all"
                  >
                    <PhoneOff className="w-3 h-3" />
                    <span>End Call</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* PIN Access Verification Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-slate-900 border border-blue-500/40 shadow-2xl space-y-5 text-left relative">
            <button
              onClick={() => setShowPinModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-lg text-white">Fellowship Meeting Access</h3>
                <p className="text-xs text-slate-400">Enter your name and meeting PIN to join</p>
              </div>
            </div>

            {!currentUser ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-slate-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <span>Member Sign-In Required</span>
                  </div>
                  <p className="leading-relaxed font-bold text-amber-200">
                    Please sign in with Google to join the fellowship meeting.
                  </p>
                </div>

                {signInError && (
                  <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-200 text-xs">
                    {signInError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    setIsSigningIn(true);
                    setSignInError('');
                    try {
                      const user = await FirebaseStorageService.signInWithGoogle();
                      setMemberName(user.name);
                    } catch (err: any) {
                      setSignInError(err.message || 'Google Sign-In failed.');
                    } finally {
                      setIsSigningIn(false);
                    }
                  }}
                  disabled={isSigningIn}
                  className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs shadow-xl flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
                  id="btn-meetings-google-signin"
                >
                  {isSigningIn ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                      <span>Signing in with Google...</span>
                    </div>
                  ) : (
                    <>
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>Sign In with Google to Join Meeting</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <form onSubmit={handleVerifyAndJoin} className="space-y-4">
              {pinError && (
                <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2 animate-shake" id="pin-error-message">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{pinError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1">
                  <UserIcon className="w-3.5 h-3.5 text-blue-400" />
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Your Full Name"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 transition-colors"
                  id="input-member-name"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  Meeting PIN *
                </label>
                <input
                  type="password"
                  required
                  value={inputPin}
                  onChange={(e) => {
                    setInputPin(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter Meeting PIN"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono tracking-widest focus:outline-none focus:border-amber-500 transition-colors"
                  id="input-meeting-pin"
                  autoFocus
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="flex-1 sm:flex-initial px-7 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 via-amber-400 to-yellow-500 hover:from-amber-300 hover:via-yellow-200 hover:to-amber-400 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/30 border border-yellow-200/80 flex items-center justify-center gap-2.5 disabled:opacity-50 transition-all transform hover:scale-105 active:scale-95 hover:shadow-yellow-400/50 relative overflow-hidden group"
                  id="btn-verify-pin"
                >
                  {/* Shimmering metallic gold shine layer */}
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
                  {isVerifying ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Joining...</span>
                    </div>
                  ) : (
                    <>
                      <Video className="w-4 h-4 text-slate-950 fill-slate-950 shrink-0" />
                      <span className="tracking-wide">TMP Meeting</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
          </div>
        </div>
      )}
    </div>
  );
};











