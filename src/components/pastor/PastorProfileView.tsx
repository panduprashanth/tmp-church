import React, { useState } from 'react';
import { 
  UserCheck, 
  Phone, 
  Mail, 
  Clock, 
  MapPin, 
  HeartHandshake, 
  BookOpen, 
  Sparkles, 
  Tv, 
  Compass, 
  Quote, 
  Award,
  Play,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Shield,
  Video,
  Plus,
  Radio,
  FileText,
  Check,
  Bell,
  Lock,
  KeyRound,
  Users
} from 'lucide-react';
import { Sermon, User } from '../../types';
import { PASTOR_IMAGE } from '../../assets/images';
import { StorageService } from '../../services/storage';
import { getJitsiMeetingUrl, PERMANENT_ROOM_NAME } from '../../services/freeJitsiService';

interface PastorProfileViewProps {
  sermons: Sermon[];
  currentUser: User | null;
  onOpenPrayerModal: () => void;
  onChangeTab: (tab: any) => void;
  onRefresh?: () => void;
}

export const PastorProfileView: React.FC<PastorProfileViewProps> = ({
  sermons,
  currentUser,
  onOpenPrayerModal,
  onChangeTab,
  onRefresh,
}) => {
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [isPhotoZoomed, setIsPhotoZoomed] = useState(false);

  // Pastor Management Form States
  const [activePastorTab, setActivePastorTab] = useState<'sermon' | 'meeting' | 'live' | 'announcement' | 'event'>('sermon');
  const [sermonTitle, setSermonTitle] = useState('');
  const [sermonYtId, setSermonYtId] = useState('');
  const [sermonCategory, setSermonCategory] = useState('Sunday Glory Message');
  const [sermonDesc, setSermonDesc] = useState('');
  const [sermonNotes, setSermonNotes] = useState('');
  const [sermonSuccess, setSermonSuccess] = useState(false);

  // Meeting Form
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingTopic, setMeetingTopic] = useState('Pastoral Care & Prayer');
  const [meetingRoom, setMeetingRoom] = useState('');
  const [meetingSuccess, setMeetingSuccess] = useState(false);

  // Meeting PIN & Attendance States
  const [meetingPin, setMeetingPin] = useState('7777');
  const [newMeetingPin, setNewMeetingPin] = useState('7777');
  const [pinUpdateSuccess, setPinUpdateSuccess] = useState(false);
  const [attendanceLogs, setAttendanceLogs] = useState<import('../../types').MeetingAttendance[]>([]);

  React.useEffect(() => {
    const unsubPin = StorageService.subscribeMeetingPin((pin) => {
      if (pin) {
        setMeetingPin(pin);
        setNewMeetingPin(pin);
      }
    });

    const unsubAttendance = StorageService.subscribeMeetingAttendance((logs) => {
      setAttendanceLogs(logs);
    });

    return () => {
      unsubPin();
      unsubAttendance();
    };
  }, []);

  const handleUpdateMeetingPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeetingPin.trim()) return;

    await StorageService.updateMeetingPin(newMeetingPin.trim(), currentUser?.name || 'Pastor Naresh');
    setPinUpdateSuccess(true);
    setTimeout(() => setPinUpdateSuccess(false), 3000);
  };

  // Live Stream Form
  const [liveYtId, setLiveYtId] = useState('');
  const [liveSuccess, setLiveSuccess] = useState(false);

  // Announcement Form
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementContent, setAnnouncementContent] = useState('');
  const [announcementCategory, setAnnouncementCategory] = useState<'General' | 'Worship' | 'Youth' | 'Outreach' | 'Urgent'>('General');
  const [announcementSuccess, setAnnouncementSuccess] = useState(false);

  // Event Form
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('10:00 AM');
  const [eventLocation, setEventLocation] = useState('Main Sanctuary');
  const [eventSuccess, setEventSuccess] = useState(false);

  const isPastor = currentUser?.role === 'pastor';

  // Filter sermons specifically by Pastor Naresh Koluguri
  const pastorSermons = sermons.filter(
    (s) => s.speaker.toLowerCase().includes('naresh') || s.speaker.toLowerCase().includes('koluguri')
  );

  const handlePublishSermon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sermonTitle.trim()) return;

    let ytId = sermonYtId.trim();
    if (ytId.includes('v=')) {
      ytId = ytId.split('v=')[1]?.split('&')[0] || ytId;
    } else if (ytId.includes('youtu.be/')) {
      ytId = ytId.split('youtu.be/')[1]?.split('?')[0] || ytId;
    }

    const newSermon: Sermon = {
      id: `sermon_${Date.now()}`,
      title: sermonTitle,
      speaker: currentUser?.name || 'Pastor Naresh Koluguri',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      youtubeId: ytId || 'jfKfPfyJRdk',
      thumbnailUrl: `https://img.youtube.com/vi/${ytId || 'jfKfPfyJRdk'}/hqdefault.jpg`,
      duration: '45 mins',
      category: sermonCategory,
      description: sermonDesc || 'Special pastoral message delivered with divine revelation and power.',
      notes: sermonNotes.split('\n').filter(Boolean).length > 0
        ? sermonNotes.split('\n').filter(Boolean)
        : ['Walking in divine faith', 'Trusting in God\'s promise', 'Walking in love and light'],
    };

    StorageService.addSermon(newSermon);
    setSermonTitle('');
    setSermonYtId('');
    setSermonDesc('');
    setSermonNotes('');
    setSermonSuccess(true);
    setTimeout(() => setSermonSuccess(false), 3000);
    if (onRefresh) onRefresh();
  };

  const handlePublishMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingTitle.trim()) return;

    const cleanTitle = meetingTitle.trim().replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'Fellowship';
    const datePart = new Date().toISOString().split('T')[0];
    const roomName = meetingRoom.trim()
      ? meetingRoom.trim().replace(/\s+/g, '-')
      : `TMP-${cleanTitle}-${datePart}`;

    const meetingUrl = getJitsiMeetingUrl(roomName);

    StorageService.addMeeting({
      id: `meet_${Date.now()}`,
      title: meetingTitle,
      description: meetingTopic,
      hostName: currentUser?.name || 'Pastor Naresh Koluguri',
      hostRole: 'pastor',
      targetGroup: 'All Church Members',
      scheduledTime: new Date(Date.now() + 15 * 60000).toISOString(),
      durationMinutes: 45,
      roomName: roomName,
      jitsiRoomName: roomName,
      meetingUrl: meetingUrl,
      jitsiUrl: meetingUrl,
      status: 'upcoming',
    });

    setMeetingTitle('');
    setMeetingRoom('');
    setMeetingSuccess(true);
    setTimeout(() => setMeetingSuccess(false), 3000);
    if (onRefresh) onRefresh();
  };

  const handleUpdateLiveBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveYtId.trim()) return;

    let ytId = liveYtId.trim();
    if (ytId.includes('v=')) {
      ytId = ytId.split('v=')[1]?.split('&')[0] || ytId;
    } else if (ytId.includes('youtu.be/')) {
      ytId = ytId.split('youtu.be/')[1]?.split('?')[0] || ytId;
    }

    StorageService.updateLiveSermonUrl(ytId);
    setLiveYtId('');
    setLiveSuccess(true);
    setTimeout(() => setLiveSuccess(false), 3000);
    if (onRefresh) onRefresh();
  };

  const handlePublishAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementContent.trim()) return;

    StorageService.addAnnouncement({
      id: `ann_${Date.now()}`,
      title: announcementTitle,
      content: announcementContent,
      category: announcementCategory,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      author: currentUser?.name || 'Pastor Naresh Koluguri',
      isImportant: true,
    });

    setAnnouncementTitle('');
    setAnnouncementContent('');
    setAnnouncementSuccess(true);
    setTimeout(() => setAnnouncementSuccess(false), 3000);
    if (onRefresh) onRefresh();
  };

  const handlePublishEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;

    StorageService.addEvent({
      id: `evt_${Date.now()}`,
      title: eventTitle,
      description: eventDesc,
      date: eventDate,
      time: eventTime || '10:00 AM',
      location: eventLocation || 'Main Sanctuary',
      category: 'Worship',
      imageUrl: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&q=80&w=800',
      registeredUserIds: [],
      capacity: 200,
      speaker: currentUser?.name || 'Pastor Naresh Koluguri',
    });

    setEventTitle('');
    setEventDesc('');
    setEventDate('');
    setEventSuccess(true);
    setTimeout(() => setEventSuccess(false), 3000);
    if (onRefresh) onRefresh();
  };

  return (
    <div className="w-full px-3 py-3.5 space-y-3.5 animate-fade-in text-slate-100 relative pb-24 overflow-x-hidden">
      
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-slate-900 to-amber-950 p-5 sm:p-7 text-white shadow-2xl border border-amber-500/40">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-56 h-56 rounded-full bg-amber-500/20 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-56 h-56 rounded-full bg-purple-600/20 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col xs:flex-row items-center xs:items-start sm:items-center gap-4 sm:gap-6 text-center xs:text-left">
          {/* Official HD Studio Portrait Photo */}
          <div className="relative group shrink-0">
            <button
              onClick={() => setIsPhotoZoomed(true)}
              className="relative w-32 h-32 xs:w-36 xs:h-36 sm:w-44 sm:h-44 md:w-48 md:h-48 rounded-3xl overflow-hidden border-2 border-amber-400/90 shadow-2xl shadow-amber-500/40 bg-slate-950 focus:outline-none focus:ring-4 focus:ring-amber-400/60 ring-4 ring-amber-500/20 transition-all duration-300 transform group-hover:scale-[1.02]"
              title="Click to view full HD photo"
              id="btn-pastor-view-full-photo"
            >
              <img
                src={PASTOR_IMAGE}
                alt="Pastor Naresh Koluguri Official HD Studio Portrait"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105 contrast-[1.03] brightness-[1.02]"
                loading="eager"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                <span className="text-[10px] font-bold text-amber-300 bg-slate-950/80 px-2 py-0.5 rounded-full border border-amber-400/40 backdrop-blur-sm">
                  🔍 Click for 4K View
                </span>
              </div>
            </button>
            <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-slate-950 text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-xl border border-amber-300 whitespace-nowrap z-20">
              Founder & Pastor
            </span>
          </div>

          {/* Title & Headline */}
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider mb-2 max-w-full truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">తేజోమహిమ ప్రత్యక్షత Ministries</span>
            </div>

            <h1 className="text-xl xs:text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              Pastor Naresh Koluguri
            </h1>

            <p className="text-xs text-slate-300 mt-2 italic font-serif leading-relaxed w-full hidden xs:block">
              "Shepherding hearts into the radiant glory and revelation of Jesus Christ through word, worship, and compassionate fellowship."
            </p>

            {/* Prayer Button CTA */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center xs:justify-start gap-2">
              <button
                onClick={onOpenPrayerModal}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-extrabold text-xs shadow-xl shadow-amber-500/30 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                id="btn-pastor-request-prayer"
              >
                <HeartHandshake className="w-4 h-4 text-slate-950" />
                Request Prayer
              </button>

              <a
                href="mailto:pastor@tejomahimapratyakshatha.org"
                className="px-3.5 py-2 rounded-xl bg-slate-950/80 hover:bg-slate-900 text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center gap-2 transition-all shadow-md"
              >
                <Mail className="w-4 h-4 text-amber-400" />
                Contact
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 2. PASTOR MANAGEMENT PORTAL - Only shown when logged in as Pastor */}
      {isPastor && (
        <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950/60 to-slate-900 border-2 border-amber-400/80 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-amber-400" />
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-amber-300">Pastor Management Portal</h2>
                <p className="text-[11px] text-slate-300">Authorized pastoral tools for ministry leaders</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider">
              Pastor Mode Active
            </span>
          </div>

          {/* Management Sub-Tabs */}
          <div className="flex flex-wrap rounded-xl bg-slate-950/80 p-1 border border-slate-800 text-xs font-bold gap-1">
            <button
              type="button"
              onClick={() => setActivePastorTab('sermon')}
              className={`flex-1 min-w-[100px] py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activePastorTab === 'sermon' ? 'bg-amber-500 text-slate-950 font-extrabold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              Upload Sermon
            </button>
            <button
              type="button"
              onClick={() => setActivePastorTab('meeting')}
              className={`flex-1 min-w-[100px] py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activePastorTab === 'meeting' ? 'bg-amber-500 text-slate-950 font-extrabold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              Host Meeting
            </button>
            <button
              type="button"
              onClick={() => setActivePastorTab('live')}
              className={`flex-1 min-w-[90px] py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activePastorTab === 'live' ? 'bg-amber-500 text-slate-950 font-extrabold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Live URL
            </button>
            <button
              type="button"
              onClick={() => setActivePastorTab('announcement')}
              className={`flex-1 min-w-[110px] py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activePastorTab === 'announcement' ? 'bg-amber-500 text-slate-950 font-extrabold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              Announcement
            </button>
            <button
              type="button"
              onClick={() => setActivePastorTab('event')}
              className={`flex-1 min-w-[90px] py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activePastorTab === 'event' ? 'bg-amber-500 text-slate-950 font-extrabold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Add Event
            </button>
          </div>

          {/* Form 1: Upload Sermon */}
          {activePastorTab === 'sermon' && (
            <form onSubmit={handlePublishSermon} className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              {sermonSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs text-center font-bold flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  Sermon message published successfully!
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Sermon Title *</label>
                <input
                  type="text"
                  required
                  value={sermonTitle}
                  onChange={(e) => setSermonTitle(e.target.value)}
                  placeholder="e.g. Walking in Revelation and Power"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Series / Category</label>
                  <input
                    type="text"
                    value={sermonCategory}
                    onChange={(e) => setSermonCategory(e.target.value)}
                    placeholder="Faith & Glory Series"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">YouTube Video ID / URL</label>
                  <input
                    type="text"
                    value={sermonYtId}
                    onChange={(e) => setSermonYtId(e.target.value)}
                    placeholder="e.g. jfKfPfyJRdk"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Sermon Summary</label>
                <textarea
                  value={sermonDesc}
                  onChange={(e) => setSermonDesc(e.target.value)}
                  placeholder="Brief message outline..."
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Key Message Notes (One point per line)</label>
                <textarea
                  value={sermonNotes}
                  onChange={(e) => setSermonNotes(e.target.value)}
                  placeholder="1. Faith is substance of things hoped for&#10;2. Walking in light and truth&#10;3. Victorious living"
                  rows={3}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs shadow-md"
              >
                Publish Sermon Message
              </button>
            </form>
          )}

          {/* Form 2: Permanent Jitsi Meeting Room & PIN Management */}
          {activePastorTab === 'meeting' && (
            <div className="space-y-5 text-left">
              {/* Room Header Card */}
              <div className="p-5 rounded-2xl bg-slate-950/70 border border-blue-500/30 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                  <Video className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-white">TMP Ministries Fellowship Meeting</h4>
                  <p className="text-xs text-slate-300 mt-1">
                    Permanent 24/7 video fellowship room for all church members, prayer groups, and pastoral care.
                  </p>
                  <p className="text-[10px] font-mono text-amber-300 mt-1">
                    {getJitsiMeetingUrl(PERMANENT_ROOM_NAME)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    window.open(getJitsiMeetingUrl(PERMANENT_ROOM_NAME, currentUser?.name || 'Pastor Naresh'), '_blank');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs shadow-lg shadow-blue-600/30 transition-all transform hover:scale-105 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Join Room Directly</span>
                </button>
              </div>

              {/* Pastor PIN Management Section */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    <h4 className="font-bold text-xs text-amber-300 uppercase tracking-wider">
                      Meeting PIN Settings (Pastor Control)
                    </h4>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono font-bold">
                    PIN: {meetingPin}
                  </span>
                </div>

                {pinUpdateSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2" id="pin-success-toast">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Meeting PIN updated successfully in Firebase! Members must use this new PIN to join.</span>
                  </div>
                )}

                <form onSubmit={handleUpdateMeetingPin} className="flex flex-col sm:flex-row items-center gap-2">
                  <div className="relative flex-1 w-full">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={newMeetingPin}
                      onChange={(e) => setNewMeetingPin(e.target.value)}
                      placeholder="Set Meeting PIN (e.g. 7777)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white font-mono font-bold tracking-wider focus:outline-none focus:border-amber-500"
                      id="input-pastor-new-pin"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shrink-0 shadow-md transition-colors"
                    id="btn-update-meeting-pin"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Update PIN</span>
                  </button>
                </form>

                <p className="text-[11px] text-slate-400 italic">
                  Note: Only Pastors and Admins can view or change this PIN. Church members must ask Pastor or leaders for the active PIN.
                </p>
              </div>

              {/* Attendance Log Section */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-400" />
                    <h4 className="font-bold text-xs text-blue-300 uppercase tracking-wider">
                      Fellowship Meeting Attendance Log ({attendanceLogs.length})
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400">Recorded in Firebase</span>
                </div>

                {attendanceLogs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center italic">
                    No members have joined the fellowship room recently.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {attendanceLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-blue-600/20 text-blue-400 font-bold flex items-center justify-center text-xs shrink-0 border border-blue-500/30">
                            {log.memberName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-white block">{log.memberName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              Role: <span className="text-amber-400 uppercase">{log.role || 'member'}</span>
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] font-mono text-slate-400 block">
                            {new Date(log.joinTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="text-[9px] text-slate-500 block">
                            {new Date(log.joinTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form 3: Update Live Broadcast */}
          {activePastorTab === 'live' && (
            <form onSubmit={handleUpdateLiveBroadcast} className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              {liveSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs text-center font-bold flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  Live broadcast URL updated for all church members!
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">YouTube Live Video ID or URL *</label>
                <input
                  type="text"
                  required
                  value={liveYtId}
                  onChange={(e) => setLiveYtId(e.target.value)}
                  placeholder="e.g. https://www.youtube.com/watch?v=jfKfPfyJRdk"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-slate-950 font-bold text-xs shadow-md"
              >
                Set Live Service Stream Broadcast
              </button>
            </form>
          )}

          {/* Form 4: Send Church Announcement */}
          {activePastorTab === 'announcement' && (
            <form onSubmit={handlePublishAnnouncement} className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              {announcementSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs text-center font-bold flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  Pastoral Announcement broadcasted to all church members!
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Announcement Title *</label>
                <input
                  type="text"
                  required
                  value={announcementTitle}
                  onChange={(e) => setAnnouncementTitle(e.target.value)}
                  placeholder="e.g. Special Revival Healing Service Announcement"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                <select
                  value={announcementCategory}
                  onChange={(e) => setAnnouncementCategory(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="General">General</option>
                  <option value="Worship">Worship</option>
                  <option value="Youth">Youth</option>
                  <option value="Outreach">Outreach</option>
                  <option value="Urgent font-bold text-rose-400">Urgent Notice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Message Content *</label>
                <textarea
                  required
                  value={announcementContent}
                  onChange={(e) => setAnnouncementContent(e.target.value)}
                  placeholder="Details of the announcement for church members..."
                  rows={3}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-slate-950 font-bold text-xs shadow-md"
              >
                Send Pastoral Announcement
              </button>
            </form>
          )}

          {/* Form 5: Schedule Church Event */}
          {activePastorTab === 'event' && (
            <form onSubmit={handlePublishEvent} className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              {eventSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs text-center font-bold flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  New Church Event published successfully!
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. All-Night Miracle Prayer Vigil"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Time</label>
                  <input
                    type="text"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    placeholder="10:00 AM - 1:00 PM"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Location</label>
                <input
                  type="text"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Main Sanctuary / Online Stream"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Event Description</label>
                <textarea
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Schedule details, purpose, guest speakers..."
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-slate-950 font-bold text-xs shadow-md"
              >
                Publish Church Event
              </button>
            </form>
          )}
        </div>
      )}

      {/* 3. Pastor Biography Section */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <UserCheck className="w-5 h-5 text-amber-400" />
          <h2 className="text-base sm:text-lg font-extrabold text-white">Pastor Biography</h2>
        </div>

        <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-3 font-normal">
          <p>
            <strong className="text-amber-200">Pastor Naresh Koluguri</strong> is the lead pastor and spiritual director of <strong className="text-amber-300">తేజోమహిమ ప్రత్యక్షత (Tejomahima Prathyakshatha Ministries)</strong>. Called into full-time ministry over 10 years ago (2016), Pastor Naresh has dedicated his life to teaching God's uncompromised word, equipping believers, and nurturing a vibrant, compassionate worshipping community.
          </p>

          <p>
            Known for his deep expositional preaching and empathetic pastoral counseling, Pastor Naresh emphasizes living a life anchored in prayer, faith, and practical love for one's neighbors. Under his spiritual leadership, the church has expanded its reach across local communities and global live-streaming networks, connecting thousands in daily prayer, bible study, and fellowship.
          </p>

          <blockquote className="p-4 rounded-2xl bg-amber-500/10 border-l-4 border-amber-400 italic text-amber-200 font-serif text-xs leading-relaxed flex gap-3">
            <Quote className="w-6 h-6 text-amber-400 shrink-0 opacity-80" />
            <div>
              "Our greatest calling as a ministry is to reflect the light and glory of Christ into every broken heart and home, proving that God's grace transforms every life."
            </div>
          </blockquote>
        </div>
      </div>

      {/* 4. Ministry Vision Section */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Compass className="w-5 h-5 text-amber-400" />
          <h2 className="text-base sm:text-lg font-extrabold text-white">Ministry Vision & Pillars</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              1. Scriptural Depth & Truth
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Rooting families in timeless biblical truth through systematic sermon series, daily devotionals, and interactive Bible studies.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              2. Compassionate Intercession
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sustaining a 24/7 prayer umbrella where every member's trial is met with faithful intercessory support and personal pastoral care.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              3. Youth & Next-Gen Empowerment
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Building strong spiritual foundations for children, teenagers, and young adults to lead with integrity in modern culture.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              4. Global Digital & Local Outreach
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Leveraging technology to broadcast live services, Jitsi fellowship rooms, and food pantry drives to serve all in need.
            </p>
          </div>
        </div>
      </div>

      {/* 5. Contact Information Section */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-amber-500/30 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-extrabold text-white">Pastoral Office & Contact</h2>
          </div>
          <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Available for Counseling
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Pastoral Direct Phone</p>
              <a href="tel:+919381956744" className="text-amber-300 hover:underline font-mono mt-0.5 block font-medium">
                +91 93819 56744
              </a>
              <p className="text-[10px] text-slate-400 mt-0.5">Emergency & Prayer Line</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <Clock className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Counseling Hours</p>
              <p className="text-slate-300 mt-0.5 font-medium">FRIDAY : 10:00 AM – 3:00 PM</p>
              <p className="text-[10px] text-slate-400 mt-0.5">HANMAKONDA BRANCH</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Pastor Office</p>
              <p className="text-slate-300 mt-0.5 font-medium">Hanamkonda, Warangal, Telangana 506001</p>
              <p className="text-[10px] text-slate-400 mt-0.5">తేజోమహిమ ప్రత్యక్షత Campus</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <Calendar className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Sunday Service</p>
              <p className="text-slate-300 mt-0.5 font-medium">SUNDAY : 8:00 AM – 11:00 AM</p>
              <p className="text-[10px] text-slate-400 mt-0.5">HANAMKONDA</p>
            </div>
          </div>

          <div className="sm:col-span-2 flex items-start gap-3 p-4 rounded-2xl bg-slate-950/90 border border-amber-500/30 shadow-lg min-w-0 hover:border-amber-500/50 transition-colors">
            <Mail className="w-[17px] h-[17px] text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-200 text-xs sm:text-sm">Official Email</p>
              <a
                href="mailto:admin.tejomahimaprathyakshatha@gmail.com"
                className="text-amber-300 hover:underline font-mono mt-[1px] -ml-[9px] block text-xs sm:text-sm font-medium tracking-tight break-all"
              >
                admin.tejomahimaprathyakshatha@gmail.com
              </a>
              <p className="text-[10px] text-slate-400 mt-0.5">Direct Pastoral Mailbox</p>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Sermons by Pastor Naresh Koluguri */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Tv className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-extrabold text-white">Sermons by Pastor Naresh Koluguri</h2>
          </div>
          <button
            onClick={() => onChangeTab('live')}
            className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1"
          >
            All Sermons
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {pastorSermons.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-6">No sermons found under Pastor Naresh Koluguri.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pastorSermons.map((sermon) => (
              <div
                key={sermon.id}
                className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-900 mb-2.5">
                    <img
                      src={sermon.thumbnailUrl || 'https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&q=80&w=600'}
                      alt={sermon.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center">
                      <button
                        onClick={() => setSelectedVideoId(sermon.youtubeId)}
                        className="w-10 h-10 rounded-full bg-amber-500/90 text-slate-950 flex items-center justify-center shadow-lg transform hover:scale-110 transition-transform"
                      >
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </button>
                    </div>
                    {sermon.isLive && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[9px] font-extrabold uppercase animate-pulse">
                        LIVE NOW
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {sermon.category}
                  </span>

                  <h3 className="font-bold text-sm text-white mt-1.5 leading-snug">
                    {sermon.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                    {sermon.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    {sermon.date}
                  </span>
                  <span>{sermon.duration}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Photo Zoom Modal */}
      {isPhotoZoomed && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/95 backdrop-blur-lg animate-fade-in"
          onClick={() => setIsPhotoZoomed(false)}
        >
          <div 
            className="relative max-w-md sm:max-w-lg w-full bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-5 shadow-2xl space-y-4 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm sm:text-base">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
                <span>Pastor Naresh Koluguri — 4K Studio Portrait</span>
              </div>
              <button
                onClick={() => setIsPhotoZoomed(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors border border-slate-700"
              >
                Close
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-2xl max-h-[75vh] flex justify-center bg-slate-950 p-1">
              <img
                src={PASTOR_IMAGE}
                alt="Pastor Naresh Koluguri Official HD Studio Portrait"
                className="w-full h-auto max-h-[70vh] object-contain rounded-xl contrast-[1.03] brightness-[1.02]"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="text-center space-y-0.5">
              <p className="text-sm font-extrabold text-white">Pastor Naresh Koluguri</p>
              <p className="text-xs font-bold text-amber-300">Founder & Senior Pastor • తేజోమహిమ ప్రత్యక్షత Ministries</p>
              <p className="text-[11px] text-slate-400 pt-1">High Resolution Studio Portrait (Preserved Facial Identity)</p>
            </div>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {selectedVideoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-[380px] bg-slate-900 border border-amber-500/30 rounded-3xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-amber-200 flex items-center gap-2">
                <Tv className="w-4 h-4 text-amber-400" />
                Pastor Naresh Koluguri Sermon Video
              </h3>
              <button
                onClick={() => setSelectedVideoId(null)}
                className="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white text-xs font-bold"
              >
                Close
              </button>
            </div>

            <div className="relative aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${selectedVideoId}?autoplay=1&playsinline=1`}
                title="Pastor Sermon Video"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
              ></iframe>
            </div>
            <div className="pt-2 flex justify-end">
              <a
                href={`https://www.youtube.com/watch?v=${selectedVideoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-400 hover:text-amber-300 font-bold text-xs flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg border border-amber-500/30 transition-colors"
              >
                <span>Watch Fullscreen in YouTube App</span>
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};



