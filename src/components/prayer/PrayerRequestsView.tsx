import React, { useState } from 'react';
import { PrayerRequest, User } from '../../types';
import { Heart, Plus, MessageSquare, ShieldCheck, UserCheck, Mic, CheckCircle2, Trash2, Send, AlertCircle } from 'lucide-react';
import { StorageService } from '../../services/storage';
import { PastorVoiceReplyRecorder } from '../admin/PastorVoiceReplyRecorder';

interface PrayerRequestsViewProps {
  prayerRequests: PrayerRequest[];
  currentUser: User | null;
  onRefresh: () => void;
  onOpenSubmitModal: () => void;
  onOpenAuth: (msg?: string) => void;
}

export const PrayerRequestsView: React.FC<PrayerRequestsViewProps> = ({
  prayerRequests,
  currentUser,
  onRefresh,
  onOpenSubmitModal,
  onOpenAuth,
}) => {
  const [filter, setFilter] = useState<'all' | 'mine'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Reply and status states for Admin / Pastor
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);
  const [saveSuccessMap, setSaveSuccessMap] = useState<Record<string, boolean>>({});
  const [saveErrorMap, setSaveErrorMap] = useState<Record<string, string | null>>({});
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  const filteredRequests = prayerRequests.filter((pr) => {
    if (filter === 'mine') {
      return currentUser && (pr.userId === currentUser.id || pr.memberUid === currentUser.id);
    }
    return true;
  });

  const handlePray = async (requestId: string) => {
    if (!currentUser) {
      onOpenAuth("Please sign in with Google to pray for requests.");
      return;
    }
    await StorageService.togglePrayForRequest(requestId, currentUser.id);
    onRefresh();
  };

  const handleStatusChange = async (requestId: string, newStatus: PrayerRequest['status']) => {
    setStatusUpdatingId(requestId);
    try {
      await StorageService.updatePrayerStatus(requestId, newStatus);
      onRefresh();
    } catch (err) {
      console.error('[PrayerRequestsView] Failed to update prayer status:', err);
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
    setSaveErrorMap((prev) => ({ ...prev, [req.id]: null }));
    setSaveSuccessMap((prev) => ({ ...prev, [req.id]: false }));

    try {
      await StorageService.updatePrayerStatus(req.id, 'Answered', textToSave, 'Pastor Naresh');
      setSaveSuccessMap((prev) => ({ ...prev, [req.id]: true }));
      setTimeout(() => {
        setSaveSuccessMap((prev) => ({ ...prev, [req.id]: false }));
      }, 4000);
      onRefresh();
    } catch (err: any) {
      console.error('[PrayerRequestsView] Failed to save pastor reply in Firestore:', err);
      setSaveErrorMap((prev) => ({
        ...prev,
        [req.id]: 'Unable to send reply. Please try again.',
      }));
    } finally {
      setSavingReplyId(null);
    }
  };

  const handleDeleteReply = async (requestId: string) => {
    setSavingReplyId(requestId);
    setSaveErrorMap((prev) => ({ ...prev, [requestId]: null }));
    try {
      await StorageService.deletePastorReply(requestId);
      setReplyTextMap((prev) => ({ ...prev, [requestId]: '' }));
      setFeedbackMsg({ type: 'success', text: 'Pastor reply deleted successfully.' });
      setTimeout(() => setFeedbackMsg(null), 3000);
      onRefresh();
    } catch (err: any) {
      console.error('[PrayerRequestsView] Failed to delete pastor reply:', err);
      setSaveErrorMap((prev) => ({
        ...prev,
        [requestId]: 'Unable to delete reply. Please try again.',
      }));
    } finally {
      setSavingReplyId(null);
    }
  };

  const handleConfirmDelete = async (requestId: string) => {
    if (!requestId) return;
    setDeletingId(requestId);
    setFeedbackMsg(null);
    try {
      await StorageService.deletePrayerRequest(requestId);
      setFeedbackMsg({ type: 'success', text: 'Prayer request deleted successfully.' });
      setDeleteConfirmId(null);
      onRefresh();
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err: any) {
      console.error('[PrayerRequestsView] Failed to delete prayer request:', err);
      setFeedbackMsg({
        type: 'error',
        text: 'Unable to delete prayer request. Please try again.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-24 animate-fade-in max-w-xl mx-auto text-slate-100">
      {feedbackMsg && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 shadow-lg ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl text-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete this prayer request?</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Are you sure? This will permanently remove the prayer request and associated voice recordings.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                disabled={!!deletingId}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDelete(deleteConfirmId)}
                disabled={!!deletingId}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg shadow-rose-950/40 disabled:opacity-50 flex items-center gap-1.5"
              >
                {deletingId ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">Prayer Requests</h2>
          <p className="text-xs text-slate-400">Join together in intercessory prayer & faith</p>
        </div>
        <button
          onClick={() => {
            if (!currentUser) {
              onOpenAuth("Please sign in with Google to submit prayer requests.");
            } else {
              onOpenSubmitModal();
            }
          }}
          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Request</span>
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
            filter === 'all'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          All Requests ({prayerRequests.length})
        </button>
        {currentUser && (
          <button
            onClick={() => setFilter('mine')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              filter === 'mine'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            My Requests
          </button>
        )}
      </div>

      <div className="space-y-3">
        {filteredRequests.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <Heart className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-400">No prayer requests found</p>
            <p className="text-xs text-slate-500">Be the first to submit a prayer request.</p>
          </div>
        ) : (
          filteredRequests.map((req) => {
            const hasPrayed = currentUser && req.prayedUserIds?.includes(currentUser.id);
            const isAdminOrPastor = currentUser?.role === 'admin' || currentUser?.role === 'pastor';
            const isOwnRequest = currentUser && (req.userId === currentUser.id || req.memberUid === currentUser.id);
            const canDelete = isAdminOrPastor || isOwnRequest;
            const canSeeRealName = isAdminOrPastor || isOwnRequest || !req.isAnonymous;
            const displayName = canSeeRealName ? (req.userName || req.memberName || 'Church Member') : 'Anonymous Member';
            const currentReplyText = replyTextMap[req.id] !== undefined ? replyTextMap[req.id] : (req.pastorNote || req.pastorReply || '');

            return (
              <div
                key={req.id}
                className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all space-y-3 shadow-md"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      {displayName}
                    </span>
                    {req.status && req.status !== 'Pending' && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        req.status === 'Answered'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : req.status === 'Prayed For'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      }`}>
                        {req.status}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">{new Date(req.createdAt || req.date).toLocaleDateString()}</span>
                    {canDelete && (
                      <button
                        onClick={() => setDeleteConfirmId(req.id)}
                        disabled={deletingId === req.id}
                        className="px-2 py-0.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold flex items-center gap-1 transition-colors disabled:opacity-50"
                        title="Delete prayer request"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{deletingId === req.id ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-medium whitespace-pre-wrap">{req.description || req.title || req.prayerText || ''}</p>

                {/* Member Voice Recording if present */}
                {(req.voiceUrl || req.audioUrl) && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                      <span className="flex items-center gap-1">
                        <Mic className="w-3.5 h-3.5" /> Voice Prayer Message
                      </span>
                      <span>{req.voiceDuration || ''}</span>
                    </div>
                    <audio controls src={req.voiceUrl || req.audioUrl} className="w-full h-8 rounded mt-1" preload="none" />
                  </div>
                )}

                {/* Pastor/Admin Written Answer / Reply if present */}
                {(req.pastorNote || req.pastorReply) && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1.5 animate-fade-in">
                    <div className="flex items-center justify-between text-emerald-300 font-bold">
                      <span className="flex items-center gap-1.5 text-emerald-300">
                        <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Pastor/Admin Reply</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {req.pastorReplyAt && (
                          <span className="text-[10px] text-emerald-400/80 font-normal">
                            {new Date(req.pastorReplyAt).toLocaleString()}
                          </span>
                        )}
                        {isAdminOrPastor && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReply(req.id)}
                            disabled={savingReplyId === req.id}
                            className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-bold transition-colors disabled:opacity-50"
                          >
                            Delete Reply
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-emerald-100 text-xs leading-relaxed font-medium whitespace-pre-wrap">{req.pastorNote || req.pastorReply}</p>
                    {req.pastorReplyBy && (
                      <p className="text-[10px] text-emerald-400/80 text-right italic font-semibold">
                        — {req.pastorReplyBy}
                      </p>
                    )}
                  </div>
                )}

                {/* Pastor Voice Reply if present */}
                {(req.pastorVoiceReplyUrl || req.adminVoiceReply?.voiceUrl) && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 animate-fade-in">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                      <span className="flex items-center gap-1.5">
                        <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Pastor Voice Reply</span>
                      </span>
                      <span className="text-[10px] text-emerald-400/80 font-normal">
                        {req.pastorVoiceReplyDuration || req.adminVoiceReply?.duration || ''}
                      </span>
                    </div>
                    <audio controls src={req.pastorVoiceReplyUrl || req.adminVoiceReply?.voiceUrl} className="w-full h-8 rounded mt-1" preload="none" />
                    {req.pastorVoiceReplyAt && (
                      <span className="text-[10px] text-emerald-400/70 block text-right italic">
                        {new Date(req.pastorVoiceReplyAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                )}

                {/* ADMIN / PASTOR INLINE REPLY CONTROLS */}
                {isAdminOrPastor && (
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-emerald-500/30 space-y-2.5 mt-2">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-400">
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-400" /> Write Pastor/Admin Reply
                      </span>
                      {saveSuccessMap[req.id] ? (
                        <span className="text-[10px] text-emerald-300 font-bold flex items-center gap-1 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Reply Sent!
                        </span>
                      ) : null}
                    </div>

                    {saveErrorMap[req.id] && (
                      <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-medium flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>{saveErrorMap[req.id]}</span>
                      </div>
                    )}

                    <textarea
                      value={currentReplyText}
                      onChange={(e) => setReplyTextMap((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Write Pastor/Admin Reply..."
                      rows={2}
                      className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
                      <PastorVoiceReplyRecorder
                        requestId={req.id}
                        currentUser={currentUser}
                        onReplySaved={onRefresh}
                      />

                      <button
                        type="button"
                        onClick={() => handleSaveReply(req)}
                        disabled={savingReplyId === req.id}
                        className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-950/30 disabled:opacity-50 shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{savingReplyId === req.id ? 'Sending...' : 'Send Reply'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t border-slate-900">
                      <span className="text-[11px] font-bold text-slate-400">Update Status:</span>
                      <select
                        value={req.status || 'Pending'}
                        disabled={statusUpdatingId === req.id}
                        onChange={(e) => handleStatusChange(req.id, e.target.value as PrayerRequest['status'])}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Prayer">In Prayer</option>
                        <option value="Prayed For">Prayed For</option>
                        <option value="Answered">Answered</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => handlePray(req.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      hasPrayed
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${hasPrayed ? 'fill-rose-400 text-rose-400' : 'text-slate-400'}`} />
                    <span>{req.prayCount || 0} Prayed</span>
                  </button>

                  <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                    {req.category || 'General'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
