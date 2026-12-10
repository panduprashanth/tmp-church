import React, { useState, useEffect } from 'react';
import {
  Mic,
  Volume2,
  Trash2,
  Clock,
  User as UserIcon,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Settings,
  RefreshCw,
  MessageSquare,
  Send,
} from 'lucide-react';
import { PrayerRequest, User, VoiceRecordItem, VoiceRetentionSettings } from '../../types';
import { StorageService } from '../../services/storage';
import { PastorVoiceReplyRecorder } from '../admin/PastorVoiceReplyRecorder';

interface RecentVoiceRecordsViewProps {
  prayerRequests: PrayerRequest[];
  currentUser: User | null;
  isAdmin?: boolean;
  onRefresh: () => void;
}

export const RecentVoiceRecordsView: React.FC<RecentVoiceRecordsViewProps> = ({
  prayerRequests,
  currentUser,
  isAdmin = false,
  onRefresh,
}) => {
  const [retentionSettings, setRetentionSettings] = useState<VoiceRetentionSettings>({ retentionDays: 7, updatedAt: '' });
  const [selectedRetentionDays, setSelectedRetentionDays] = useState<number>(7);
  const [isSavingRetention, setIsSavingRetention] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [deleteTargetItem, setDeleteTargetItem] = useState<{ requestId: string; target: 'member' | 'admin_reply' } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  // Subscribe retention settings for admin
  useEffect(() => {
    if (isAdmin) {
      const unsub = StorageService.subscribeVoiceRetentionSettings((settings) => {
        setRetentionSettings(settings);
        setSelectedRetentionDays(settings.retentionDays || 7);
      });
      return () => unsub();
    }
  }, [isAdmin]);

  const [locallyDeletedIds, setLocallyDeletedIds] = useState<Set<string>>(new Set());

  const handleStatusChange = async (requestId: string, newStatus: PrayerRequest['status']) => {
    setStatusUpdatingId(requestId);
    try {
      await StorageService.updatePrayerStatus(requestId, newStatus);
      onRefresh();
    } catch (err) {
      console.error('Failed to update prayer status:', err);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleSaveReply = async (req: PrayerRequest) => {
    const textToSave =
      replyTextMap[req.id] !== undefined
        ? replyTextMap[req.id]
        : req.pastorNote || req.pastorReply || '';

    setSavingReplyId(req.id);
    try {
      await StorageService.updatePrayerStatus(req.id, 'Answered', textToSave, 'Pastor Naresh');
      setToastMsg('Pastor reply saved to Firestore!');
      setTimeout(() => setToastMsg(null), 3500);
      onRefresh();
    } catch (err: any) {
      console.error('[RecentVoiceRecordsView] Failed to save pastor reply in Firestore:', err);
      alert('Failed to save pastor reply: ' + (err?.message || 'Firestore write error'));
    } finally {
      setSavingReplyId(null);
    }
  };

  // Extract all relevant voice record items
  const rawVoiceItems: VoiceRecordItem[] = [];

  prayerRequests.forEach((req) => {
    // Member only sees their own recordings unless Admin
    if (!isAdmin && currentUser && req.userId !== currentUser.id) {
      return;
    }

    // Member Voice Prayer
    if (req.voiceUrl) {
      rawVoiceItems.push({
        id: `m_voice_${req.id}`,
        requestId: req.id,
        requestTitle: req.title,
        category: req.category,
        memberName: req.userName || 'Church Member',
        memberUserId: req.userId,
        type: 'member_prayer',
        voiceUrl: req.voiceUrl,
        duration: req.voiceDuration || 'Voice Note',
        createdAt: req.createdAt || req.date,
        createdBy: req.userName || 'Member',
      });
    }

    // Admin Voice Reply
    if (req.adminVoiceReply?.voiceUrl) {
      rawVoiceItems.push({
        id: `a_voice_${req.id}`,
        requestId: req.id,
        requestTitle: req.title,
        category: req.category,
        memberName: req.userName || 'Church Member',
        memberUserId: req.userId,
        type: 'admin_reply',
        voiceUrl: req.adminVoiceReply.voiceUrl,
        duration: req.adminVoiceReply.duration || 'Voice Note',
        createdAt: req.adminVoiceReply.createdAt || req.date,
        createdBy: req.adminVoiceReply.adminName || 'Pastor / Admin',
      });
    }
  });

  // Filter out locally deleted items instantly
  const voiceItems = rawVoiceItems.filter((item) => !locallyDeletedIds.has(item.id));

  // Sort newest first
  voiceItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleSaveRetention = async () => {
    setIsSavingRetention(true);
    try {
      await StorageService.updateVoiceRetentionSettings({
        retentionDays: selectedRetentionDays,
        updatedAt: new Date().toISOString(),
      });
      setToastMsg('Retention settings updated!');
      setTimeout(() => setToastMsg(null), 3000);
    } catch (e: any) {
      alert('Failed to update retention: ' + e.message);
    } finally {
      setIsSavingRetention(false);
    }
  };

  const handleRunCleanupNow = async () => {
    setIsCleaningUp(true);
    try {
      const result = await StorageService.cleanupExpiredVoiceRecordings(selectedRetentionDays);
      setToastMsg(`Cleanup complete! Removed ${result.deletedCount} expired recordings.`);
      onRefresh();
      setTimeout(() => setToastMsg(null), 4000);
    } catch (e: any) {
      alert('Cleanup failed: ' + e.message);
    } finally {
      setIsCleaningUp(false);
    }
  };

  const handleDeletePermanently = async () => {
    if (!deleteTargetItem) return;
    const { requestId, target } = deleteTargetItem;
    const targetItemId = target === 'member' ? `m_voice_${requestId}` : `a_voice_${requestId}`;

    setIsDeleting(true);
    try {
      await StorageService.deleteVoiceRecording(requestId, target);

      // Mutate prayer request object in memory
      const targetPrayer = prayerRequests.find((p) => p.id === requestId);
      if (targetPrayer) {
        if (target === 'member') {
          delete targetPrayer.voiceUrl;
          delete targetPrayer.voiceDuration;
          delete targetPrayer.voiceDurationSeconds;
        } else if (target === 'admin_reply') {
          delete targetPrayer.adminVoiceReply;
        }
      }

      setLocallyDeletedIds((prev) => new Set(prev).add(targetItemId));
      setToastMsg('Voice recording deleted permanently.');
      setDeleteTargetItem(null);

      // Non-blocking background sync
      setTimeout(() => {
        onRefresh();
      }, 50);

      setTimeout(() => setToastMsg(null), 3000);
    } catch (e: any) {
      console.error('Error deleting voice recording:', e);
      alert('Delete failed: ' + (e.message || 'Unknown error'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4 text-slate-100">
      {toastMsg && (
        <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Admin Retention Settings Controls */}
      {isAdmin && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <Settings className="w-4 h-4" />
              Voice Recording Retention Policy
            </h4>
            <button
              onClick={handleRunCleanupNow}
              disabled={isCleaningUp}
              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold flex items-center gap-1 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isCleaningUp ? 'animate-spin' : ''}`} />
              <span>{isCleaningUp ? 'Cleaning...' : 'Run Cleanup Now'}</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Configure automatic server-side deletion period for voice recordings. Written prayer requests will be preserved permanently.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[1, 3, 7, 14, 30].map((days) => (
              <button
                key={days}
                onClick={() => setSelectedRetentionDays(days)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedRetentionDays === days
                    ? 'bg-amber-400 text-slate-950 font-black shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {days} {days === 1 ? 'Day' : 'Days'}
              </button>
            ))}

            <button
              onClick={handleSaveRetention}
              disabled={isSavingRetention || selectedRetentionDays === retentionSettings.retentionDays}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs hover:bg-emerald-400 disabled:opacity-40 transition-all ml-auto"
            >
              {isSavingRetention ? 'Saving...' : 'Save Policy'}
            </button>
          </div>
        </div>
      )}

      {/* Recent Voice Records Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
          <Mic className="w-4 h-4 text-amber-400" />
          <span>Recent Voice Records ({voiceItems.length})</span>
        </h3>
        <span className="text-[10px] text-slate-400">
          {isAdmin ? 'All Authorized Records' : 'My Account Voice Records'}
        </span>
      </div>

      {/* Voice Items Grid / List */}
      {voiceItems.length === 0 ? (
        <div className="p-8 text-center bg-slate-900/60 rounded-3xl border border-slate-800 space-y-2">
          <Mic className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-xs text-slate-400 font-medium">No voice recordings available.</p>
          <p className="text-[10px] text-slate-500">
            {isAdmin
              ? 'Voice prayers submitted by members or replies sent by admin will appear here.'
              : 'Record a voice prayer when submitting a prayer request to listen to it here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {voiceItems.map((item) => {
            const canDeleteVoice = isAdmin;

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border transition-all ${
                  item.type === 'admin_reply'
                    ? 'bg-slate-900/90 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                    : 'bg-slate-900/90 border-amber-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          item.type === 'admin_reply'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.type === 'admin_reply' ? '🙏 Pastor Voice Reply' : '🎙️ Member Voice Prayer'}
                      </span>
                      <span className="text-xs font-bold text-white truncate max-w-[200px]">
                        {item.requestTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                      <span className="flex items-center gap-1">
                        <UserIcon className="w-3 h-3 text-slate-500" />
                        {item.memberName}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                      <span>•</span>
                      <span className="text-slate-300 font-medium">{item.duration}</span>
                    </div>
                  </div>

                  {/* Synchronized Delete Button for Admin & Recording Owner */}
                  {canDeleteVoice && (
                    <button
                      onClick={() =>
                        setDeleteTargetItem({
                          requestId: item.requestId,
                          target: item.type === 'admin_reply' ? 'admin_reply' : 'member',
                        })
                      }
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs flex items-center gap-1 shrink-0 transition-colors"
                      title="Delete voice recording permanently"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] hidden sm:inline">Delete</span>
                    </button>
                  )}
                </div>

              {/* HTML5 Audio Player */}
              <audio
                controls
                src={item.voiceUrl}
                className="w-full h-9 rounded-xl border border-slate-800 my-2"
                preload="none"
              />

              {/* Admin Reply & Status Controls */}
              {isAdmin && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2 mt-2">
                  {(() => {
                    const parentReq = prayerRequests.find((p) => p.id === item.requestId);
                    const currentStatus = parentReq?.status || 'Pending';
                    const currentNote = replyTextMap[item.requestId] !== undefined ? replyTextMap[item.requestId] : (parentReq?.pastorNote || '');

                    return (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-400">Prayer Status:</span>
                            <select
                              value={currentStatus}
                              disabled={statusUpdatingId === item.requestId}
                              onChange={(e) => handleStatusChange(item.requestId, e.target.value as PrayerRequest['status'])}
                              className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-0.5 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-500"
                            >
                              <option value="Pending">Pending</option>
                              <option value="In Prayer">In Prayer</option>
                              <option value="Prayed For">Prayed For</option>
                              <option value="Answered">Answered</option>
                            </select>
                          </div>
                        </div>

                        {/* Pastor Answer / Reply Note */}
                        <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" /> Pastor Answer / Reply Note
                            </span>
                            {(parentReq?.pastorNote || parentReq?.pastorReply) && (
                              <span className="text-[10px] text-emerald-300 font-medium flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Saved
                              </span>
                            )}
                          </div>

                          <textarea
                            value={currentNote}
                            onChange={(e) => setReplyTextMap((prev) => ({ ...prev, [item.requestId]: e.target.value }))}
                            placeholder="Type pastoral reply, encouraging answer, or prayer note..."
                            rows={2}
                            className="w-full p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                          />

                          <div className="flex items-center justify-between pt-1">
                            <PastorVoiceReplyRecorder
                              requestId={item.requestId}
                              currentUser={currentUser}
                              onReplySaved={onRefresh}
                            />

                            {parentReq && (
                              <button
                                type="button"
                                onClick={() => handleSaveReply(parentReq)}
                                disabled={savingReplyId === item.requestId}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 transition-all disabled:opacity-50"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>{savingReplyId === item.requestId ? 'Saving...' : 'Save Pastor Reply'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal for Permanent Deletion */}
      {deleteTargetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl text-slate-100">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/30">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-base text-white">Delete this voice recording?</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This recording will be permanently removed for the member and administrators.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteTargetItem(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeletePermanently}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Permanently</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
