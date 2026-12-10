import React, { useState, useRef, useEffect } from 'react';
import { Tv, Play, Search, Radio, MessageSquare, Send, FileText, Check, Video, Edit3, Youtube, ExternalLink, Bell, Sparkles, Trash2, Heart, MessageCircle, Maximize2, RefreshCw, Rss } from 'lucide-react';
import { Sermon, User as UserType, LiveChatMessage } from '../../types';
import { StorageService } from '../../services/storage';
import { PASTOR_IMAGE, CHURCH_LOGO } from '../../assets/images';
import { YouTubeService, YouTubeChannelData, YOUTUBE_CHANNEL_HANDLE, YOUTUBE_CHANNEL_ID } from '../../services/youtubeService';

interface LiveServicesViewProps {
  sermons: Sermon[];
  currentUser: UserType | null;
  onRefresh: () => void;
}

const DEFAULT_SERMON: Sermon = {
  id: 'default_live_sermon',
  title: 'Tejomahima Prathyakshatha Worship Service',
  speaker: 'Pastor Naresh Koluguri',
  date: 'Live Service',
  duration: '1h 30m',
  category: 'Sunday Glory Message',
  youtubeId: 'jfKfPfyJRdk',
  description: 'Welcome to Tejomahima Prathyakshatha Ministries live stream. Worship with us in spirit and truth.',
  isLive: true,
};

export const LiveServicesView: React.FC<LiveServicesViewProps> = ({ sermons = [], currentUser, onRefresh }) => {
  const playerRef = useRef<HTMLDivElement>(null);
  const previousSermons = sermons.filter((s) => s && !s.isLive);

  // Real-time Firestore live_streams state
  const [realtimeLiveStream, setRealtimeLiveStream] = useState<import('../../types').LiveStream | null>(null);
  const [activeArchiveVideo, setActiveArchiveVideo] = useState<Sermon | null>(null);
  const [isEmbedPlayerActive, setIsEmbedPlayerActive] = useState(false);

  // YouTube Channel Auto-Fetch (@thejomahima-prathyakshatha)
  const [channelData, setChannelData] = useState<YouTubeChannelData | null>(null);
  const [isRefreshingChannel, setIsRefreshingChannel] = useState(false);
  const [activeLiveSource, setActiveLiveSource] = useState<'channel_auto' | 'custom_id'>('channel_auto');

  const refreshYouTubeChannel = async () => {
    setIsRefreshingChannel(true);
    try {
      const data = await YouTubeService.fetchLatestChannelVideos();
      setChannelData(data);
    } catch (e) {
      console.error('Error auto-syncing YouTube channel:', e);
    } finally {
      setIsRefreshingChannel(false);
    }
  };

  useEffect(() => {
    refreshYouTubeChannel();
    const interval = setInterval(() => {
      refreshYouTubeChannel();
    }, 60000); // auto-check YouTube channel every 60 seconds
    return () => clearInterval(interval);
  }, []);

  // Subscribe to live_streams collection in real-time
  React.useEffect(() => {
    const unsubscribe = StorageService.subscribeToLiveStream((stream) => {
      setRealtimeLiveStream(stream);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const [activeTab, setActiveTab] = useState<'live' | 'archive'>('live');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'notes'>('chat');

  // Admin YouTube Live Updater Modal
  const [isEditLiveUrlOpen, setIsEditLiveUrlOpen] = useState(false);
  const [newLiveYoutubeId, setNewLiveYoutubeId] = useState('');
  const [newLiveTitle, setNewLiveTitle] = useState('Tejomahima Prathyakshatha Live Broadcast');
  const [newLiveSpeaker, setNewLiveSpeaker] = useState('Pastor Naresh Koluguri');
  const [newLiveDesc, setNewLiveDesc] = useState('Live streaming praise, worship, and divine word.');

  const isAdminOrPastor = currentUser?.role === 'admin' || currentUser?.role === 'pastor';

  // Active video/stream ID for specific video comments
  const activeStreamOrVideoId =
    activeTab === 'live'
      ? realtimeLiveStream?.youtubeId || DEFAULT_SERMON.youtubeId
      : activeArchiveVideo?.youtubeId || 'archive_general';

  // Real-time Firestore Live Chat Messages
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = StorageService.subscribeLiveChat(activeStreamOrVideoId, (messages) => {
      if (messages.length === 0) {
        // Fallback default initial comments if no comments in Firestore for this video yet
        const defaultMsgs: LiveChatMessage[] = [
          {
            id: `seed_1_${activeStreamOrVideoId}`,
            streamOrVideoId: activeStreamOrVideoId,
            user: 'Mary J.',
            userRole: 'member',
            text: 'Amen! Glorious worship today church family! 🙏',
            time: '10:04 AM',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: `seed_2_${activeStreamOrVideoId}`,
            streamOrVideoId: activeStreamOrVideoId,
            user: 'Pastor Naresh Koluguri',
            userRole: 'pastor',
            text: 'Welcome everyone joining online! Drop your prayer requests or praises in chat.',
            time: '10:05 AM',
            createdAt: new Date(Date.now() - 3000000).toISOString(),
          },
          {
            id: `seed_3_${activeStreamOrVideoId}`,
            streamOrVideoId: activeStreamOrVideoId,
            user: 'Grace Taylor',
            userRole: 'member',
            text: 'The presence of God is so tangible right now! Praise the Lord ✝️',
            time: '10:10 AM',
            createdAt: new Date(Date.now() - 1800000).toISOString(),
          },
        ];
        setChatMessages(defaultMsgs);
      } else {
        setChatMessages(messages);
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [activeStreamOrVideoId]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const msgToSend: LiveChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      streamOrVideoId: activeStreamOrVideoId,
      user: currentUser?.name || 'Church Member',
      userId: currentUser?.id || 'anonymous',
      userRole: currentUser?.role || 'member',
      userAvatar: currentUser?.photoURL || currentUser?.avatar,
      text: newMessage.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: new Date().toISOString(),
    };

    StorageService.addLiveChatMessage(msgToSend);
    setNewMessage('');
  };

  const handleQuickReaction = (reactionText: string) => {
    const msgToSend: LiveChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      streamOrVideoId: activeStreamOrVideoId,
      user: currentUser?.name || 'Church Member',
      userId: currentUser?.id || 'anonymous',
      userRole: currentUser?.role || 'member',
      userAvatar: currentUser?.photoURL || currentUser?.avatar,
      text: reactionText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: new Date().toISOString(),
    };

    StorageService.addLiveChatMessage(msgToSend);
  };

  const handleDeleteChatMessage = (msgId: string) => {
    if (msgId.startsWith('seed_')) {
      setChatMessages((prev) => prev.filter((m) => m.id !== msgId));
    } else {
      StorageService.deleteLiveChatMessage(msgId);
    }
  };

  const handleUpdateLiveVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLiveYoutubeId.trim()) return;

    let ytId = newLiveYoutubeId.trim();
    if (ytId.includes('v=')) {
      ytId = ytId.split('v=')[1]?.split('&')[0] || ytId;
    } else if (ytId.includes('youtu.be/')) {
      ytId = ytId.split('youtu.be/')[1]?.split('?')[0] || ytId;
    }

    StorageService.updateLiveStream(
      ytId,
      newLiveTitle.trim() || 'Tejomahima Prathyakshatha Live Broadcast',
      newLiveSpeaker.trim() || 'Pastor Naresh Koluguri',
      newLiveDesc.trim() || 'Live streaming praise, worship, and divine word.'
    );

    setNewLiveYoutubeId('');
    setIsEditLiveUrlOpen(false);
    onRefresh();
  };

  const handleEndLiveStream = () => {
    StorageService.endLiveStream();
    onRefresh();
  };

  const scrollToPlayer = () => {
    if (playerRef.current) {
      playerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Active video ID logic incorporating auto-fetched YouTube channel
  const activeLiveVideoId =
    realtimeLiveStream && realtimeLiveStream.isLive && realtimeLiveStream.youtubeId
      ? realtimeLiveStream.youtubeId
      : channelData?.latestVideoId || 'HqpYqZU_FGU';

  const activeLiveTitle =
    realtimeLiveStream && realtimeLiveStream.isLive && realtimeLiveStream.title
      ? realtimeLiveStream.title
      : channelData?.latestVideoTitle || 'Tejomahima Prathyakshatha Worship Service';

  const activeLiveEmbedUrl =
    activeLiveSource === 'channel_auto' && realtimeLiveStream?.isLive
      ? YouTubeService.getLiveChannelEmbedUrl(true)
      : `https://www.youtube.com/embed/${activeLiveVideoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;

  // Merge auto-fetched channel videos with sermons list
  const allChannelSermons = React.useMemo(() => {
    const fetchedSermons: Sermon[] = (channelData?.videos || []).map((v) => ({
      id: v.id,
      title: v.title,
      speaker: v.speaker,
      date: v.date,
      duration: v.duration,
      category: v.category,
      youtubeId: v.youtubeId,
      thumbnailUrl: v.thumbnail,
      description: v.description,
      isLive: false,
    }));

    const existingMap = new Map<string, Sermon>();
    previousSermons.forEach((s) => {
      if (s.youtubeId) existingMap.set(s.youtubeId, s);
    });
    fetchedSermons.forEach((s) => {
      if (s.youtubeId) existingMap.set(s.youtubeId, s);
    });

    return Array.from(existingMap.values());
  }, [previousSermons, channelData]);

  const filteredArchives = allChannelSermons.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.speaker.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', ...Array.from(new Set(allChannelSermons.map((s) => s.category)))];

  const youtubeChannelUrl = 'https://www.youtube.com/@thejomahima-prathyakshatha?sub_confirmation=1';

  return (
    <div className="w-full px-3 py-3.5 space-y-3.5 animate-fade-in text-slate-100 pb-24 overflow-x-hidden">
      {/* YouTube Channel Header Bar */}
      <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3 flex-1 min-w-[240px]">
          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-amber-400 bg-slate-950 shadow-md shrink-0 flex items-center justify-center">
            <img
              src={CHURCH_LOGO}
              alt="Tejomahima Prathyakshatha"
              className="w-full h-full object-contain p-0.5 rounded-full"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/logo.png';
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm font-bold text-white truncate">Tejomahima Prathyakshatha</h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30">
                Official YouTube
              </span>
            </div>
            <p className="text-xs text-amber-400 font-mono flex items-center gap-1 mt-0.5 truncate">
              <Rss className="w-3 h-3 text-rose-500 animate-pulse shrink-0" />
              <span>Auto-Syncing @thejomahima-prathyakshatha</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={refreshYouTubeChannel}
            disabled={isRefreshingChannel}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 active:scale-95 min-h-[36px]"
            title="Auto-refresh latest videos from YouTube channel"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isRefreshingChannel ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          <a
            href={youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all shrink-0 min-h-[36px]"
          >
            <Youtube className="w-4 h-4 fill-white" />
            <span>Subscribe</span>
          </a>
        </div>
      </div>

      {/* Main Mode Navigation Tabs */}
      <div className="flex rounded-2xl bg-slate-900/90 border border-amber-500/30 p-1.5 text-xs font-bold backdrop-blur-md shadow-lg">
        <button
          onClick={() => {
            setActiveTab('live');
            scrollToPlayer();
          }}
          className={`flex-1 min-h-[44px] py-2.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 ${
            activeTab === 'live'
              ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
          id="btn-tab-live-service"
        >
          <Radio className="w-4 h-4 text-rose-600 animate-pulse" />
          Live Stream
        </button>
        <button
          onClick={() => setActiveTab('archive')}
          className={`flex-1 min-h-[44px] py-2.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 ${
            activeTab === 'archive'
              ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
          id="btn-tab-sermon-archive"
        >
          <Video className="w-4 h-4 text-amber-950" />
          Past Sermons
        </button>
      </div>

      {/* Main Video Player Embed Container / Live Stream View */}
      <div ref={playerRef} className="rounded-3xl bg-slate-900/90 overflow-hidden shadow-2xl border border-amber-500/40 backdrop-blur-md scroll-mt-20">
        {activeTab === 'live' ? (
          <div>
            {/* Live Stream Mode Selector Bar */}
            <div className="bg-slate-950 px-3 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <Youtube className="w-4 h-4 text-rose-500" />
                <span>YouTube Channel Stream (@thejomahima-prathyakshatha)</span>
              </div>

              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setActiveLiveSource('channel_auto')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    activeLiveSource === 'channel_auto'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Auto Channel Live
                </button>
                <button
                  onClick={() => setActiveLiveSource('custom_id')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    activeLiveSource === 'custom_id'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Latest Video
                </button>
              </div>
            </div>

            {/* Video Frame & Player */}
            <div className="relative aspect-video bg-black w-full overflow-hidden group">
              {isEmbedPlayerActive ? (
                <iframe
                  src={activeLiveEmbedUrl}
                  title={activeLiveTitle}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen
                ></iframe>
              ) : (
                <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
                  <img
                    src={`https://i.ytimg.com/vi/${activeLiveVideoId}/hqdefault.jpg`}
                    alt={activeLiveTitle}
                    className="w-full h-full object-cover opacity-80"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = CHURCH_LOGO;
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent flex flex-col items-center justify-center p-4 text-center">
                    <button
                      onClick={() => setIsEmbedPlayerActive(true)}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-2xl transition-transform hover:scale-110 active:scale-95 ring-4 ring-rose-500/50 mb-3 group/btn"
                      title="Click to Play Live Stream"
                      id="btn-play-embed-stream"
                    >
                      <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-white ml-1 text-white group-hover/btn:scale-110 transition-transform" />
                    </button>
                    <span className="text-xs sm:text-sm font-bold text-white drop-shadow-md bg-slate-950/80 px-3 py-1 rounded-full border border-slate-700">
                      Tap to Play Stream
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Video Quick Toolbar: Open in YouTube App & Fullscreen Helper */}
            <div className="bg-slate-950 px-3 py-2 border-b border-slate-800 flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1 font-mono truncate">
                <Youtube className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>Auto-playing channel broadcast</span>
              </span>
              <a
                href={
                  activeLiveSource === 'channel_auto'
                    ? 'https://www.youtube.com/@thejomahima-prathyakshatha/live'
                    : `https://www.youtube.com/watch?v=${activeLiveVideoId}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/30 transition-colors shrink-0"
              >
                <ExternalLink className="w-3 h-3" /> Open in YouTube App
              </a>
            </div>

            {/* Live Stream Header / Info Box */}
            <div className="p-4 sm:p-5 bg-slate-900 border-b border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-600/40 ring-2 ring-rose-400/80 animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
                  <span>LIVE / AUTOMATIC STREAM</span>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-xs text-amber-300 font-mono">Channel: @thejomahima-prathyakshatha</span>
                  {isAdminOrPastor && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setIsEditLiveUrlOpen(true)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors border border-amber-500/40 min-h-[36px]"
                        id="btn-edit-live-yt"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Override Video ID
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <h1 className="text-base sm:text-lg font-bold text-white leading-snug">{activeLiveTitle}</h1>

              <div className="flex items-center gap-2.5 mt-2">
                <img
                  src={PASTOR_IMAGE}
                  alt="Pastor Naresh Koluguri"
                  className="w-8 h-8 rounded-full object-cover border-2 border-amber-400 shrink-0 shadow-md contrast-[1.02]"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <p className="text-xs text-amber-300 font-bold">Speaker: Pastor Naresh Koluguri</p>
                  <p className="text-[11px] text-slate-400">TMP Ministries • Tejomahima Prathyakshatha</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                Automatically connected to YouTube Channel <strong className="text-amber-300">@thejomahima-prathyakshatha</strong>. Whenever a new live stream or service video goes live on YouTube, this app instantly updates and plays it here.
              </p>
            </div>
          </div>
        ) : (
          /* Archive Player Mode */
          <div>
            {activeArchiveVideo ? (
              <div>
                <div className="relative aspect-video bg-black w-full overflow-hidden group">
                  <iframe
                    src={`https://www.youtube.com/embed/${activeArchiveVideo.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                    title={activeArchiveVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                  ></iframe>
                </div>

                {/* Video Quick Toolbar: Open in YouTube App & Fullscreen Helper */}
                <div className="bg-slate-950 px-3 py-1.5 border-b border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 flex items-center gap-1 font-mono">
                    <Youtube className="w-3.5 h-3.5 text-rose-500" /> Tap YouTube icon on video for native fullscreen
                  </span>
                  <a
                    href={`https://www.youtube.com/watch?v=${activeArchiveVideo.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/30 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" /> Open App Full Screen
                  </a>
                </div>

                <div className="p-4 sm:p-5 bg-slate-900 border-b border-slate-800">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 mb-2">
                    <Play className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    {activeArchiveVideo.category}
                  </span>
                  <h1 className="text-base sm:text-lg font-bold text-white leading-snug">{activeArchiveVideo.title}</h1>
                  <p className="text-xs text-amber-300 font-bold mt-1">Speaker: {activeArchiveVideo.speaker}</p>
                  {activeArchiveVideo.description && (
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">{activeArchiveVideo.description}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-950/60">
                Select a sermon from the archive list below to watch recorded preaching.
              </div>
            )}
          </div>
        )}

        {/* Live Fellowship Chat & Sermon Notes Section */}
        <div className="bg-slate-900/90 p-4 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5 mb-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <button
                onClick={() => setActiveSubTab('chat')}
                className={`pb-1 px-3 border-b-2 transition-all flex items-center gap-1.5 min-h-[38px] ${
                  activeSubTab === 'chat'
                    ? 'border-amber-400 text-amber-300 font-bold'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-amber-400" />
                <span>Live Fellowship Chat</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold">
                  {chatMessages.length}
                </span>
              </button>

              <button
                onClick={() => setActiveSubTab('notes')}
                className={`pb-1 px-3 border-b-2 transition-all flex items-center gap-1.5 min-h-[38px] ${
                  activeSubTab === 'notes'
                    ? 'border-amber-400 text-amber-300 font-bold'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Sermon Notes & Verses</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
              <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                TMP Online Community
              </span>
            </div>
          </div>

          {activeSubTab === 'chat' ? (
            <div className="space-y-3">
              {/* Quick Worship Reaction Chips */}
              <div className="w-full max-w-full overflow-x-auto scrollbar-none py-0.5">
                <div className="flex items-center gap-1.5 min-w-max">
                  <span className="text-[10px] text-amber-400/90 font-bold shrink-0 mr-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" /> Quick Praise:
                  </span>
                  {[
                    '🙏 Amen!',
                    '🙌 Hallelujah!',
                    '✝️ Praise God!',
                    '❤️ Praying for Healing',
                    '🔥 Powerful Word!',
                    '✨ Glory to God!',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickReaction(chip)}
                      className="px-2.5 py-1 rounded-full bg-slate-800/90 hover:bg-amber-500/20 hover:text-amber-300 text-[11px] font-semibold text-slate-200 border border-slate-700/80 transition-all shrink-0 cursor-pointer active:scale-95 shadow-sm"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Messages List */}
              <div ref={chatContainerRef} className="h-56 overflow-y-auto space-y-2.5 pr-1.5 scrollbar-thin">
                {chatMessages.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs italic bg-slate-950/40 rounded-2xl border border-slate-800">
                    No fellowship comments yet. Be the first to share an amen, praise, or prayer request!
                  </div>
                ) : (
                  chatMessages.map((msg) => {
                    const isAuthor = currentUser?.id && msg.userId === currentUser.id;
                    const canDelete = isAdminOrPastor || isAuthor;
                    const isPastorMsg = msg.userRole === 'pastor';

                    return (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-2xl text-xs border transition-all ${
                          isPastorMsg
                            ? 'bg-amber-950/30 border-amber-500/40 text-amber-100 shadow-md ring-1 ring-amber-500/20'
                            : 'bg-slate-800/80 border-slate-700/60 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {msg.userAvatar ? (
                              <img src={msg.userAvatar} alt="" className="w-5 h-5 rounded-full object-cover shrink-0 border border-amber-400/50" />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center justify-center shrink-0 border border-amber-500/40">
                                {msg.user.charAt(0)}
                              </div>
                            )}
                            <span className={`font-bold text-[12px] truncate ${isPastorMsg ? 'text-amber-300 font-extrabold' : 'text-slate-100'}`}>
                              {msg.user}
                            </span>
                            {isPastorMsg && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black uppercase tracking-wider shrink-0 shadow-sm">
                                Pastor
                              </span>
                            )}
                            {msg.userRole === 'admin' && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-600 text-white font-extrabold uppercase shrink-0 shadow-sm">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[9px] text-slate-400 font-mono">{msg.time}</span>
                            {canDelete && (
                              <button
                                onClick={() => handleDeleteChatMessage(msg.id)}
                                className="text-rose-400 hover:text-rose-300 p-1 rounded transition-colors"
                                title="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-slate-200 leading-relaxed text-[12px] pl-1 font-normal">{msg.text}</p>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Chat Input Form */}
              <form onSubmit={handleSendMessage} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Share an amen, praise, or prayer request in chat..."
                  className="flex-1 min-h-[44px] bg-slate-950/80 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 shadow-inner"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs hover:bg-amber-400 shadow-md flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0 gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <p className="font-bold text-amber-300 text-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Key Message Outline & Scriptures:
                </p>
                <span className="text-[10px] text-slate-400 font-mono">Pastor Naresh Koluguri</span>
              </div>

              {activeArchiveVideo?.notes && activeArchiveVideo.notes.length > 0 ? (
                activeArchiveVideo.notes.map((note, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-start gap-2.5 shadow-sm">
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed text-slate-200">{note}</span>
                  </div>
                ))
              ) : (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-start gap-2.5 shadow-sm">
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold text-amber-300 block">Focus Word: Divine Glory & Victory</span>
                      <p className="text-slate-300 leading-relaxed">
                        "Then Jesus spoke to them again, saying, 'I am the light of the world. He who follows Me shall not walk in darkness, but have the light of life.'" — John 8:12
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-start gap-2.5 shadow-sm">
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold text-amber-300 block">Prophetic Confession:</span>
                      <p className="text-slate-300 leading-relaxed">
                        "The Lord is my light and my salvation; whom shall I fear? The Lord is the strength of my life; of whom shall I be afraid?" — Psalm 27:1
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-start gap-2.5 shadow-sm">
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold text-amber-300 block">Healing & Deliverance Promise:</span>
                      <p className="text-slate-300 leading-relaxed">
                        "He sent His word and healed them, and delivered them from their destructions." — Psalm 107:20
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Latest Sermons Section Below Live Player */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Video className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Latest Sermons
            </h3>
          </div>
          <a
            href={youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-amber-400 hover:underline font-semibold flex items-center gap-1"
          >
            <span>View all on YouTube</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search latest sermons by title or speaker..."
              className="w-full min-h-[44px] bg-slate-900 border border-slate-800 rounded-2xl pl-10 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500 shadow-inner"
            />
          </div>

          <div className="w-full max-w-full overflow-x-auto scrollbar-none py-0.5">
            <div className="flex items-center gap-2 min-w-max">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sermon Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredArchives.map((sermon) => (
            <div
              key={sermon.id}
              onClick={() => {
                setActiveArchiveVideo(sermon);
                setActiveTab('archive');
                scrollToPlayer();
              }}
              className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/50 transition-all cursor-pointer flex gap-3 shadow-md group hover:bg-slate-850"
            >
              <div className="relative w-28 h-20 rounded-xl overflow-hidden shrink-0 bg-slate-950 border border-slate-700/80">
                <img
                  src={sermon.thumbnailUrl || 'https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&q=80&w=600'}
                  alt={sermon.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                  <div className="p-1.5 rounded-full bg-amber-500 text-slate-950 shadow-lg">
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                  </div>
                </div>
                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-mono text-slate-300">
                  {sermon.duration}
                </span>
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div>
                  <span className="text-[9px] font-extrabold text-amber-400 uppercase tracking-wider block">{sermon.category}</span>
                  <h4 className="font-bold text-xs text-white truncate mt-0.5 group-hover:text-amber-300 transition-colors">{sermon.title}</h4>
                  <p className="text-[11px] text-slate-300 truncate mt-0.5">{sermon.speaker}</p>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                  <span>{sermon.date}</span>
                  <span className="text-amber-400 font-bold group-hover:underline flex items-center gap-0.5">
                    Watch <Play className="w-2.5 h-2.5 fill-amber-400" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Admin YouTube Live Edit Modal */}
      {isEditLiveUrlOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-[420px] bg-slate-900 border border-amber-500/30 rounded-3xl p-5 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
                <Youtube className="w-4 h-4 text-rose-500" />
                Launch / Update YouTube Live Stream
              </h3>
              <button
                onClick={() => setIsEditLiveUrlOpen(false)}
                className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white min-w-[32px] min-h-[32px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateLiveVideo} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  YouTube Video Link or ID *
                </label>
                <input
                  type="text"
                  required
                  value={newLiveYoutubeId}
                  onChange={(e) => setNewLiveYoutubeId(e.target.value)}
                  placeholder="e.g. jfKfPfyJRdk or https://youtube.com/watch?v=..."
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Broadcast Title
                </label>
                <input
                  type="text"
                  value={newLiveTitle}
                  onChange={(e) => setNewLiveTitle(e.target.value)}
                  placeholder="Sunday Service / Special Praise Worship"
                  className="w-full min-h-[40px] bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Speaker
                </label>
                <input
                  type="text"
                  value={newLiveSpeaker}
                  onChange={(e) => setNewLiveSpeaker(e.target.value)}
                  placeholder="Pastor Naresh Koluguri"
                  className="w-full min-h-[40px] bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newLiveDesc}
                  onChange={(e) => setNewLiveDesc(e.target.value)}
                  placeholder="Brief message outline or welcome note..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Saving this will update Firestore collection <code className="text-amber-300 font-mono">live_streams</code> with <code className="text-emerald-400 font-mono">isLive = true</code> and immediately broadcast the live video to all connected clients!
              </p>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-md"
              >
                Broadcast Live Service
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

