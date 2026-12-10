import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Tv,
  HeartHandshake,
  ChevronRight,
  Play,
  Clock,
  UserCheck,
  Share2,
  Bookmark,
  Video,
  Sparkles,
  Wand2,
  MapPin,
  Radio,
  Youtube,
} from 'lucide-react';

import {
  Announcement,
  ChurchEvent,
  Meeting,
  Sermon,
  User,
} from '../../types';

import { DAILY_BIBLE_VERSES } from '../../data/initialData';
import { StorageService } from '../../services/storage';
import { ActiveTab } from '../layout/BottomNav';
import {
  PASTOR_IMAGE,
  CHURCH_LOGO,
} from '../../assets/images';

interface DashboardViewProps {
  announcements: Announcement[];
  upcomingEvents: ChurchEvent[];
  meetings: Meeting[];
  latestSermon: Sermon | undefined;
  currentUser: User | null;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenPrayerModal: () => void;
  onRefresh: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  upcomingEvents,
  meetings = [],
  latestSermon,
  onChangeTab,
  onOpenPrayerModal,
}) => {
  const [verseIndex, setVerseIndex] = useState(0);

  const currentVerse =
    DAILY_BIBLE_VERSES[
      verseIndex % DAILY_BIBLE_VERSES.length
    ];

  const [bookmarked, setBookmarked] =
    useState(false);

  const [copiedVerse, setCopiedVerse] =
    useState(false);
const sermonsList = StorageService.getSermons();

  const handleNextVerse = () => {
    const nextIdx =
      (verseIndex + 1) %
      DAILY_BIBLE_VERSES.length;

    setVerseIndex(nextIdx);
    setBookmarked(false);
  };

  const handleShareVerse = () => {
    navigator.clipboard.writeText(
      `"${currentVerse.text}" - ${currentVerse.reference}`
    );

    setCopiedVerse(true);

    setTimeout(
      () => setCopiedVerse(false),
      2000
    );
  };
const handleYouTubeClick = (
    e?: React.MouseEvent
  ) => {
    if (e) e.preventDefault();

    const channelUrl =
      'https://www.youtube.com/@thejomahima-prathyakshatha';

    const isMobile =
      /iPhone|iPad|iPod|Android/i.test(
        navigator.userAgent
      );

    if (isMobile) {
      const appUrl =
        'vnd.youtube://www.youtube.com/@thejomahima-prathyakshatha';

      const start = Date.now();

      window.location.href = appUrl;

      setTimeout(() => {
        if (Date.now() - start < 1200) {
          window.open(
            channelUrl,
            '_blank',
            'noopener,noreferrer'
          );
        }
      }, 500);
    } else {
      window.open(
        channelUrl,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  return (
    <div className="w-full px-3 py-3.5 flex flex-col space-y-4 text-white animate-fade-in pb-28 overflow-x-hidden">

      {/* 1. HERO MINISTRY BRANDING BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border-2 border-amber-500/40 px-6 py-5 sm:px-8 sm:py-6 shadow-2xl text-center space-y-3 w-full">

        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center w-full">

          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-amber-400 bg-slate-950 shadow-2xl shadow-amber-500/40 flex items-center justify-center shrink-0 mb-2 ring-4 ring-amber-500/20">

            <img
              src={CHURCH_LOGO}
              alt="Tejomahima Prathyakshatha Logo"
              className="w-full h-full object-contain p-0.5 rounded-full hover:scale-105 transition-transform duration-300"
            />

          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/50 text-[10px] sm:text-xs font-black tracking-wider mb-1.5 max-w-[90%] truncate">

            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />

            <span className="truncate">
              తేజోమహిమ ప్రత్యక్షత
            </span>

          </div>

          <h1 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 tracking-tight leading-tight max-w-[90%] mx-auto px-4 text-center break-words whitespace-normal my-1">
            TMP CHURCH
          </h1>

          <p className="text-xs text-amber-300/90 font-semibold tracking-wide mt-1 text-center">
            Faith • Hope • Divine Revelation
          </p>

        </div>
      </div>

      {/* 2. PASTOR NARESH FEATURED CENTERPIECE CARD */}
      <div
        onClick={() => onChangeTab('pastor')}
        className="w-full bg-gradient-to-b from-slate-900/95 to-slate-950/95 border-2 border-amber-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl backdrop-blur-md flex flex-col items-center text-center space-y-3.5 cursor-pointer hover:border-amber-400 transition-all transform hover:-translate-y-0.5 group relative overflow-hidden"
      >

        <div className="w-[210px] h-[270px] xs:w-[230px] xs:h-[290px] rounded-3xl overflow-hidden border-2 border-amber-400/90 bg-slate-950 shadow-2xl shadow-amber-500/30 ring-4 ring-amber-500/20 shrink-0 relative">

          <img
            src={PASTOR_IMAGE}
            alt="Pastor Naresh Koluguri Official HD Portrait"
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105 contrast-[1.03] brightness-[1.02]"
            referrerPolicy="no-referrer"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-3">

            <span className="text-[11px] font-black text-amber-300 bg-slate-950/90 px-3 py-1 rounded-full border border-amber-400/50 backdrop-blur-md shadow-xl">
              Tap to View Pastoral Profile →
            </span>

          </div>

        </div>

        <div className="flex flex-col items-center space-y-1">

          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/50 text-[10px] sm:text-xs font-black uppercase tracking-wider">

            <UserCheck className="w-3.5 h-3.5 text-amber-400" />

            <span>Founder & Pastor</span>

          </div>

          <h2 className="text-xl font-black text-white tracking-wide">
            Pastor Naresh Koluguri
          </h2>

          <p className="text-xs text-amber-200/90 font-serif italic max-w-xs leading-relaxed">
            "Shepherding hearts into the radiant glory and revelation of Jesus Christ."
          </p>

        </div>
      </div>

      {/* 3. PRIMARY ACTION BUTTONS */}
      <div className="grid grid-cols-2 gap-3 w-full">

        <button
          onClick={() => onChangeTab('live')}
          className="w-full py-3.5 px-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-xl shadow-amber-500/25 flex items-center justify-center gap-2 transition-all text-center min-h-[50px] active:scale-95"
          id="btn-dash-watch-live"
        >
          <Tv className="w-4.5 h-4.5 text-slate-950 shrink-0" />
          <span>Watch Live Broadcast</span>
        </button>

        <button
          onClick={onOpenPrayerModal}
          className="w-full py-3.5 px-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-amber-200 border-2 border-amber-500/50 hover:border-amber-400 text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all shadow-xl min-h-[50px] text-center active:scale-95"
          id="btn-dash-submit-prayer"
        >
          <HeartHandshake className="w-4.5 h-4.5 text-amber-400 shrink-0" />
          <span>Prayer Request</span>
        </button>

      </div>

      {/* 3A. BOOK AN APPOINTMENT */}
      <button
        onClick={() =>
          onChangeTab('appointments')
        }
        className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] border border-emerald-300/60"
        id="btn-dash-book-appointment"
      >
        <Calendar className="w-5 h-5 shrink-0" />

        <span>
          Book an Appointment
        </span>

        <ChevronRight className="w-4 h-4 shrink-0" />
      </button>

      <style>{`
        @keyframes goldGlowPulse {
          0%, 100% {
            box-shadow:
              0 0 12px rgba(245, 158, 11, 0.4),
              0 0 4px rgba(245, 158, 11, 0.2);
            transform: scale(1);
          }

          50% {
            box-shadow:
              0 0 24px rgba(245, 158, 11, 0.85),
              0 0 10px rgba(245, 158, 11, 0.5);
            transform: scale(1.06);
          }
        }

        .gold-glow-pulse {
          animation: goldGlowPulse 2s infinite ease-in-out;
        }
      `}</style>

      {/* 3B. OFFICIAL YOUTUBE CHANNEL CARD */}
      <div
        onClick={handleYouTubeClick}
        className="w-full flex flex-col sm:flex-row items-center justify-between gap-3.5 p-4.5 rounded-3xl bg-slate-900/95 border-2 border-amber-500/40 shadow-2xl hover:border-amber-400 transition-all cursor-pointer group relative overflow-hidden backdrop-blur-md"
        title="Watch Pastor on YouTube"
      >

        <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 via-amber-400/15 to-transparent opacity-70 group-hover:opacity-100 transition-opacity pointer-events-none" />

        <div className="flex items-center gap-3.5 min-w-0 flex-1 relative z-10 w-full sm:w-auto">

          <div className="relative shrink-0 flex items-center justify-center min-w-[50px] min-h-[50px]">

            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-300 p-0.5 shadow-[0_0_18px_rgba(245,158,11,0.6)] group-hover:shadow-[0_0_30px_rgba(245,158,11,0.9)] group-hover:scale-110 transition-all duration-300 flex items-center justify-center gold-glow-pulse">

              <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center border border-amber-300/40">

                <Youtube className="w-6 h-6 text-amber-400 fill-amber-400 group-hover:text-amber-300 group-hover:fill-amber-300 transition-colors" />

              </div>

            </div>

          </div>

          <div className="min-w-0 flex-1">

            <div className="flex items-center gap-2 flex-wrap">

              <p className="font-extrabold text-slate-100 text-sm">
                Tejomahima Prathyakshatha Ministries
              </p>

              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase tracking-wider">
                Live Sermons
              </span>

            </div>

            <p className="text-amber-300 font-mono text-xs mt-0.5 font-bold tracking-tight truncate">
              @thejomahima-prathyakshatha
            </p>

            <p className="text-[11px] text-slate-300 mt-0.5 font-medium">
              Official Church YouTube Channel
            </p>

          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-800">

          <button
            type="button"
            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all active:scale-95 cursor-pointer border border-amber-300/60"
          >
            <Youtube className="w-4 h-4 fill-slate-950 text-slate-950" />
            <span>Watch on YouTube</span>
          </button>

        </div>
      </div>

      {/* 4. DAILY BIBLE VERSE & AI DEVOTIONAL CARD */}
      <div className="w-full bg-slate-900/95 border border-amber-500/30 rounded-3xl p-5 shadow-2xl backdrop-blur-md flex flex-col space-y-3.5">

        <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">

          <div className="flex items-center gap-2">

            <BookOpen className="w-4 h-4 text-amber-400" />

            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              ఈనాటి వాగ్దానము (Daily Bible Promise)
            </span>

          </div>

          <button
            onClick={handleNextVerse}
            className="text-[11px] font-extrabold text-amber-300 hover:text-amber-200 underline decoration-amber-400/50 underline-offset-2 transition-colors"
          >
            తదుపరి వాక్యము →
          </button>

        </div>

        <blockquote className="text-sm sm:text-base font-serif italic text-amber-50 leading-relaxed py-1 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
          "{currentVerse.text}"
        </blockquote>

        <div className="flex items-center justify-between text-xs">

          <span className="text-[10px] text-amber-200/70 font-semibold">
            {currentVerse.theme} • {currentVerse.translation}
          </span>

          <span className="font-extrabold text-amber-400">
            — {currentVerse.reference}
          </span>

        </div>
<div className="pt-2 border-t border-amber-500/15 flex items-center justify-between text-xs text-amber-200/80 gap-2 flex-wrap">

          <div className="flex items-center gap-2">

            <button
              onClick={() =>
                setBookmarked(!bookmarked)
              }
              className={`flex items-center gap-1.5 text-[11px] font-bold transition-all px-2.5 py-1 rounded-xl border ${
                bookmarked
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                  : 'bg-slate-950/60 border-slate-800 text-slate-300'
              }`}
            >

              <Bookmark
                className={`w-3.5 h-3.5 ${
                  bookmarked
                    ? 'fill-amber-400 text-amber-400'
                    : ''
                }`}
              />

              {bookmarked
                ? 'భద్రపరిచారు'
                : 'భద్రపరచు'}

            </button>

            <button
              onClick={handleShareVerse}
              className="flex items-center gap-1.5 text-[11px] font-bold hover:text-amber-200 transition-all px-2.5 py-1 rounded-xl bg-slate-950/60 border border-amber-500/20 text-amber-300"
            >

              <Share2 className="w-3.5 h-3.5 text-amber-400" />

              {copiedVerse
                ? 'కాపీ అయింది!'
                : 'షేర్ చేయండి'}

            </button>

          </div>
</div>
      </div>

      {/* 5. UPCOMING FELLOWSHIP EVENTS CARD */}
      <div className="w-full bg-slate-900/95 border border-amber-500/30 rounded-3xl p-5 shadow-2xl backdrop-blur-md flex flex-col space-y-3">

        <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">

          <div className="flex items-center gap-2">

            <Calendar className="w-4 h-4 text-amber-400" />

            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Upcoming Fellowship & Services
            </span>

          </div>

          <button
            onClick={() => onChangeTab('events')}
            className="text-[11px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-0.5"
          >
            Calendar
            <ChevronRight className="w-3 h-3" />
          </button>

        </div>

        <div className="flex flex-col space-y-2.5">

          {upcomingEvents
            .slice(0, 2)
            .map((evt) => (
              <div
                key={evt.id}
                onClick={() =>
                  onChangeTab('events')
                }
                className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/20 flex flex-col space-y-2 cursor-pointer hover:border-amber-400/60 transition-colors"
              >

                <div className="flex items-center justify-between">

                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {evt.category}
                  </span>

                  <span className="text-[10px] text-amber-200/80 font-bold flex items-center gap-1 font-mono">

                    <Clock className="w-3 h-3 text-amber-400" />

                    {evt.date} • {evt.time}

                  </span>

                </div>

                <h4 className="font-extrabold text-xs text-white leading-snug">
                  {evt.title}
                </h4>

                <p className="text-[11px] text-slate-300 font-medium flex items-center gap-1 truncate">

                  <MapPin className="w-3 h-3 text-amber-400 shrink-0" />

                  {evt.location}

                </p>

              </div>
            ))}

        </div>
      </div>

      {/* 6. PERMANENT 24/7 VIDEO FELLOWSHIP ROOM */}
      <div className="w-full bg-slate-900/95 border border-blue-500/30 rounded-3xl p-5 shadow-2xl backdrop-blur-md flex flex-col space-y-3">

        <div className="flex items-center justify-between pb-2 border-b border-blue-500/20">

          <div className="flex items-center gap-2">

            <Video className="w-4 h-4 text-blue-400" />

            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-300">
              Virtual Video Fellowship
            </span>

          </div>

          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse flex items-center gap-1">

            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />

            24/7 ONLINE ROOM

          </span>

        </div>

        <div className="p-4 rounded-2xl bg-slate-950/80 border border-blue-500/30 flex flex-col space-y-3">

          <div className="flex items-center justify-between">

            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
              Interactive Room
            </span>

            <span className="text-[10px] font-mono text-amber-300 font-bold">
              Room: TejomahimaPrathyakshatha
            </span>

          </div>

          <div>

            <h4 className="font-black text-sm text-white">
              TMP Ministries Live Video Room
            </h4>

            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Join online fellowship, group prayer intercession, and virtual pastoral consultation anytime.
            </p>

          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">

            <span className="text-[11px] text-slate-400 font-medium">
              No installation required
            </span>

            <button
              type="button"
              onClick={() =>
                onChangeTab('meetings')
              }
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/30 transition-transform active:scale-95"
              id="btn-dash-join-fellowship"
            >

              <Video className="w-3.5 h-3.5" />

              <span>Join Video Room</span>

            </button>

          </div>

        </div>
      </div>

      {/* 7. RECENT SERMONS ARCHIVE */}
      <div className="w-full bg-slate-900/95 border border-amber-500/30 rounded-3xl p-5 shadow-2xl backdrop-blur-md flex flex-col space-y-3">

        <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">

          <div className="flex items-center gap-2">

            <Tv className="w-4 h-4 text-amber-400" />

            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Recent Preachings & Sermons
            </span>

          </div>

          <button
            onClick={() => onChangeTab('live')}
            className="text-[11px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-0.5"
          >
            All Sermons
            <ChevronRight className="w-3 h-3" />
          </button>

        </div>

        <div className="flex flex-col space-y-2.5">

          {sermonsList
            .slice(0, 2)
            .map((sermon) => (
              <div
                key={sermon.id}
                onClick={() =>
                  onChangeTab('live')
                }
                className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/20 flex items-center justify-between gap-3 cursor-pointer hover:border-amber-400/60 transition-colors"
              >

                <div className="flex-1 min-w-0 flex flex-col space-y-1">

                  <div className="flex items-center gap-2">

                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {sermon.category || 'Sermon'}
                    </span>

                    {sermon.isLive && (
                      <span className="text-[9px] font-extrabold text-rose-400 uppercase tracking-widest flex items-center gap-1">

                        <Radio className="w-3 h-3 text-rose-500 animate-pulse" />

                        Live Now

                      </span>
                    )}

                  </div>

                  <h4 className="font-extrabold text-xs text-white leading-snug truncate">
                    {sermon.title}
                  </h4>

                  <p className="text-[11px] text-amber-200/80 font-medium">
                    {sermon.speaker}
                  </p>

                </div>

                <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">

                  <Play className="w-4 h-4 fill-slate-950 ml-0.5" />

                </div>

              </div>
            ))}

        </div>
      </div>

    </div>
  );
};