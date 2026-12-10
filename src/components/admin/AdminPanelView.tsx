import React, { useEffect, useState } from 'react';

import {
  User,
  Announcement,
  Meeting,
  Sermon,
  ChurchEvent,
  PrayerRequest,
  AppNotification,
  Appointment,
  AppointmentStatus,
} from '../../types';

import {
  Shield,
  Users,
  Bell,
  Calendar,
  CalendarCheck,
  Video,
  FileText,
  CheckCircle2,
  CheckCircle,
  XCircle,
  RefreshCw,
  Trash2,
  HeartHandshake,
  Mic,
  Clock,
  UserCheck,
  ShieldCheck,
  MessageSquare,
  Send,
  AlertCircle,
  Heart,
} from 'lucide-react';

import { StorageService } from '../../services/storage';
import { FirebaseStorageService } from '../../services/firebaseService';
import { PastorVoiceReplyRecorder } from './PastorVoiceReplyRecorder';

interface AdminPanelViewProps {
  currentUser: User;
  users: User[];
  announcements: Announcement[];
  meetings: Meeting[];
  sermons: Sermon[];
  events: ChurchEvent[];
  prayerRequests: PrayerRequest[];
  notifications: AppNotification[];
  onRefresh: () => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  currentUser,
  users,
  announcements,
  meetings,
  sermons,
  events,
  prayerRequests,
  notifications,
  onRefresh,
}) => {
  // ================= EXISTING ADMIN STATE =================

  const [pinInput, setPinInput] = useState('');
  const [pinStatus, setPinStatus] = useState('');
  const [isUpdatingPin, setIsUpdatingPin] = useState(false);

  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(
    null
  );

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [replyTextMap, setReplyTextMap] = useState<
    Record<string, string>
  >({});

  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);

  const [saveSuccessMap, setSaveSuccessMap] = useState<
    Record<string, boolean>
  >({});

  const [saveErrorMap, setSaveErrorMap] = useState<
    Record<string, string | null>
  >({});

  // ================= APPOINTMENT STATE =================

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [appointmentLoading, setAppointmentLoading] =
    useState(true);

  const [appointmentActionId, setAppointmentActionId] =
    useState<string | null>(null);

  const [appointmentNoteMap, setAppointmentNoteMap] =
    useState<Record<string, string>>({});

  const [rescheduleDateMap, setRescheduleDateMap] =
    useState<Record<string, string>>({});

  const [rescheduleTimeMap, setRescheduleTimeMap] =
    useState<Record<string, string>>({});

  // ================= LOAD APPOINTMENTS IN REAL TIME =================

  useEffect(() => {
    setAppointmentLoading(true);

    const unsubscribe =
      FirebaseStorageService.subscribeAppointments((items) => {
        const sorted = [...items].sort((a, b) => {
          const aTime = new Date(a.createdAt).getTime();
          const bTime = new Date(b.createdAt).getTime();

          return bTime - aTime;
        });

        setAppointments(sorted);
        setAppointmentLoading(false);
      });

    return () => {
      unsubscribe();
    };
  }, []);

  // ================= PIN =================

  const handleUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!pinInput.trim()) return;

    setIsUpdatingPin(true);
    setPinStatus('');

    try {
      await StorageService.updateMeetingPin(
        pinInput.trim(),
        'Pastor Naresh'
      );

      setPinStatus('Meeting PIN updated successfully!');
      setPinInput('');

      onRefresh();
    } catch {
      setPinStatus('Failed to update PIN');
    } finally {
      setIsUpdatingPin(false);
    }
  };

  // ================= PRAYER STATUS =================

  const handleStatusChange = async (
    requestId: string,
    newStatus: PrayerRequest['status']
  ) => {
    setStatusUpdatingId(requestId);

    try {
      await StorageService.updatePrayerStatus(
        requestId,
        newStatus
      );

      onRefresh();
    } catch (err) {
      console.error(
        'Failed to update prayer status:',
        err
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // ================= SAVE PRAYER REPLY =================

  const handleSaveReply = async (req: PrayerRequest) => {
    const textToSave =
      replyTextMap[req.id] !== undefined
        ? replyTextMap[req.id]
        : req.pastorNote || req.pastorReply || '';

    setSavingReplyId(req.id);

    setSaveErrorMap((prev) => ({
      ...prev,
      [req.id]: null,
    }));

    setSaveSuccessMap((prev) => ({
      ...prev,
      [req.id]: false,
    }));

    try {
      await StorageService.updatePrayerStatus(
        req.id,
        'Answered',
        textToSave,
        'Pastor Naresh'
      );

      setSaveSuccessMap((prev) => ({
        ...prev,
        [req.id]: true,
      }));

      setTimeout(() => {
        setSaveSuccessMap((prev) => ({
          ...prev,
          [req.id]: false,
        }));
      }, 4000);

      onRefresh();
    } catch (err: any) {
      console.error(
        '[AdminPanelView] Failed to save pastor reply in Firestore:',
        err
      );

      setSaveErrorMap((prev) => ({
        ...prev,
        [req.id]: 'Unable to send reply. Please try again.',
      }));
    } finally {
      setSavingReplyId(null);
    }
  };

  // ================= DELETE PRAYER REPLY =================

  const handleDeleteReply = async (
    requestId: string
  ) => {
    setSavingReplyId(requestId);

    setSaveErrorMap((prev) => ({
      ...prev,
      [requestId]: null,
    }));

    try {
      await StorageService.deletePastorReply(
        requestId
      );

      setReplyTextMap((prev) => ({
        ...prev,
        [requestId]: '',
      }));

      setFeedbackMsg({
        type: 'success',
        text: 'Pastor reply deleted successfully.',
      });

      setTimeout(() => {
        setFeedbackMsg(null);
      }, 3000);

      onRefresh();
    } catch (err: any) {
      console.error(
        '[AdminPanelView] Failed to delete pastor reply:',
        err
      );

      setSaveErrorMap((prev) => ({
        ...prev,
        [requestId]:
          'Unable to delete reply. Please try again.',
      }));
    } finally {
      setSavingReplyId(null);
    }
  };

  // ================= DELETE PRAYER =================

  const handleConfirmDelete = async (
    requestId: string
  ) => {
    if (!requestId) return;

    setDeletingId(requestId);
    setFeedbackMsg(null);

    try {
      await StorageService.deletePrayerRequest(
        requestId
      );

      setFeedbackMsg({
        type: 'success',
        text: 'Prayer request deleted successfully.',
      });

      setDeleteConfirmId(null);

      onRefresh();

      setTimeout(() => {
        setFeedbackMsg(null);
      }, 4000);
    } catch (err: any) {
      console.error(
        '[AdminPanelView] Failed to delete prayer request:',
        err
      );

      setFeedbackMsg({
        type: 'error',
        text:
          'Unable to delete prayer request. Please try again.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ================= APPOINTMENT STATUS =================

  const handleAppointmentStatus = async (
    appointmentId: string,
    status: AppointmentStatus
  ) => {
    setAppointmentActionId(appointmentId);

    try {
      const note =
        appointmentNoteMap[appointmentId]?.trim() ||
        undefined;

      await FirebaseStorageService.updateAppointmentStatus(
        appointmentId,
        status,
        note
      );

      setFeedbackMsg({
        type: 'success',
        text:
          status === 'Confirmed'
            ? 'Appointment confirmed successfully.'
            : status === 'Rejected'
              ? 'Appointment rejected.'
              : 'Appointment status updated successfully.',
      });

      setTimeout(() => {
        setFeedbackMsg(null);
      }, 3000);

      onRefresh();
    } catch (error) {
      console.error(
        '[AdminPanelView] Failed to update appointment:',
        error
      );

      setFeedbackMsg({
        type: 'error',
        text:
          'Unable to update appointment. Please try again.',
      });
    } finally {
      setAppointmentActionId(null);
    }
  };

  // ================= RESCHEDULE APPOINTMENT =================

  const handleRescheduleAppointment = async (
    appointment: Appointment
  ) => {
    const newDate =
      rescheduleDateMap[appointment.id] ||
      appointment.date;

    const newTime =
      rescheduleTimeMap[appointment.id] ||
      appointment.time;

    if (!newDate || !newTime) {
      setFeedbackMsg({
        type: 'error',
        text: 'Please select a new date and time.',
      });

      return;
    }

    setAppointmentActionId(appointment.id);

    try {
      const note =
        appointmentNoteMap[appointment.id]?.trim() ||
        undefined;

      await FirebaseStorageService.rescheduleAppointment(
        appointment.id,
        newDate,
        newTime,
        note
      );

      setFeedbackMsg({
        type: 'success',
        text:
          'Appointment rescheduled successfully.',
      });

      setTimeout(() => {
        setFeedbackMsg(null);
      }, 3000);

      onRefresh();
    } catch (error) {
      console.error(
        '[AdminPanelView] Failed to reschedule appointment:',
        error
      );

      setFeedbackMsg({
        type: 'error',
        text:
          'Unable to reschedule appointment. Please try again.',
      });
    } finally {
      setAppointmentActionId(null);
    }
  };

  // ================= APPOINTMENT COUNTS =================

  const pendingAppointments = appointments.filter(
    (appointment) =>
      appointment.status === 'Pending'
  );

  const confirmedAppointments = appointments.filter(
    (appointment) =>
      appointment.status === 'Confirmed'
  );

  const rescheduledAppointments = appointments.filter(
    (appointment) =>
      appointment.status === 'Rescheduled'
  );

  const rejectedAppointments = appointments.filter(
    (appointment) =>
      appointment.status === 'Rejected'
  );

  // ================= UI =================

  return (
    <div className="p-4 space-y-6 animate-fade-in max-w-2xl mx-auto text-slate-100 pb-24">

      {/* ================= FEEDBACK ================= */}

      {feedbackMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 shadow-xl animate-fade-in ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}

          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}

      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl text-slate-100">

            <div className="flex items-center gap-3">

              <div className="p-2.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h3 className="text-base font-bold text-white">
                  Delete this prayer request?
                </h3>

                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Are you sure? This will permanently remove
                  the prayer request and associated voice
                  recordings.
                </p>
              </div>

            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">

              <button
                type="button"
                onClick={() =>
                  setDeleteConfirmId(null)
                }
                disabled={!!deletingId}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  handleConfirmDelete(deleteConfirmId)
                }
                disabled={!!deletingId}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg shadow-rose-950/40 disabled:opacity-50 flex items-center gap-1.5"
              >
                {deletingId
                  ? 'Deleting...'
                  : 'Delete'}
              </button>

            </div>
          </div>
        </div>
      )}

      {/* ================= ADMIN HEADER ================= */}

      <div className="flex items-center justify-between border-b border-slate-800 pb-3">

        <div className="flex items-center gap-2">

          <Shield className="w-6 h-6 text-amber-400" />

          <div>
            <h2 className="text-lg font-black text-white">
              Admin Dashboard
            </h2>

            <p className="text-xs text-slate-400">
              Full administrative control & pastoral oversight
            </p>
          </div>

        </div>

        <button
          onClick={onRefresh}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition-colors"
          title="Refresh Data"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

      </div>

      {/* ================= QUICK STATS ================= */}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">

        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Users className="w-4 h-4 text-blue-400 mx-auto mb-1" />
          <div className="text-lg font-black text-white">
            {users.length}
          </div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">
            Members
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Calendar className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
          <div className="text-lg font-black text-white">
            {events.length}
          </div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">
            Events
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Video className="w-4 h-4 text-amber-400 mx-auto mb-1" />
          <div className="text-lg font-black text-white">
            {sermons.length}
          </div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">
            Sermons
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <FileText className="w-4 h-4 text-rose-400 mx-auto mb-1" />
          <div className="text-lg font-black text-white">
            {prayerRequests.length}
          </div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">
            Prayers
          </div>
        </div>

      </div>

      {/* ================= APPOINTMENT STATS ================= */}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">

        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center">
          <CalendarCheck className="w-4 h-4 text-amber-400 mx-auto mb-1" />

          <div className="text-lg font-black text-white">
            {pendingAppointments.length}
          </div>

          <div className="text-[10px] text-amber-300 font-bold uppercase">
            Pending
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center">
          <CheckCircle className="w-4 h-4 text-emerald-400 mx-auto mb-1" />

          <div className="text-lg font-black text-white">
            {confirmedAppointments.length}
          </div>

          <div className="text-[10px] text-emerald-300 font-bold uppercase">
            Confirmed
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-center">
          <RefreshCw className="w-4 h-4 text-blue-400 mx-auto mb-1" />

          <div className="text-lg font-black text-white">
            {rescheduledAppointments.length}
          </div>

          <div className="text-[10px] text-blue-300 font-bold uppercase">
            Rescheduled
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center">
          <XCircle className="w-4 h-4 text-rose-400 mx-auto mb-1" />

          <div className="text-lg font-black text-white">
            {rejectedAppointments.length}
          </div>

          <div className="text-[10px] text-rose-300 font-bold uppercase">
            Rejected
          </div>
        </div>

      </div>

      {/* ================= MEETING SECURITY PIN ================= */}

      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">

        <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
          <Shield className="w-4 h-4 text-amber-400" />
          Fellowship Meeting Security PIN
        </h3>

        <p className="text-xs text-slate-400">
          Update the access PIN for the permanent online
          fellowship room.
        </p>

        <form
          onSubmit={handleUpdatePin}
          className="flex gap-2"
        >

          <input
            type="text"
            value={pinInput}
            onChange={(e) =>
              setPinInput(e.target.value)
            }
            placeholder="Enter new 4+ digit PIN"
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
          />

          <button
            type="submit"
            disabled={
              isUpdatingPin || !pinInput.trim()
            }
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs transition-colors"
          >
            {isUpdatingPin
              ? 'Saving...'
              : 'Update PIN'}
          </button>

        </form>

        {pinStatus && (
          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {pinStatus}
          </p>
        )}

      </div>

      {/* ========================================================= */}
      {/* ================= MEMBER APPOINTMENTS =================== */}
      {/* ========================================================= */}

      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">

        <div className="flex items-center justify-between border-b border-slate-800 pb-3">

          <div className="flex items-center gap-2">

            <CalendarCheck className="w-5 h-5 text-amber-400" />

            <div>
              <h3 className="text-sm font-black text-white">
                Member Appointments
              </h3>

              <p className="text-xs text-slate-400">
                Appointment requests from church members
              </p>
            </div>

          </div>

          <div className="flex items-center gap-2">

            {pendingAppointments.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold text-xs border border-rose-500/30 animate-pulse">
                {pendingAppointments.length} NEW
              </span>
            )}

            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-bold text-xs border border-amber-500/30">
              {appointments.length}
            </span>

          </div>

        </div>

        {appointmentLoading ? (
          <div className="p-6 text-center text-slate-500 text-xs">
            Loading appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center">

            <CalendarCheck className="w-9 h-9 text-slate-600 mx-auto mb-2" />

            <p className="text-xs text-slate-500">
              No appointment requests yet.
            </p>

            <p className="text-[10px] text-slate-600 mt-1">
              New member appointments will appear here
              automatically.
            </p>

          </div>
        ) : (
          <div className="space-y-3.5">

            {appointments.map((appointment) => {
              const isPending =
                appointment.status === 'Pending';

              const isBusy =
                appointmentActionId ===
                appointment.id;

              const note =
                appointmentNoteMap[
                  appointment.id
                ] || '';

              const displayDate =
                appointment.status === 'Rescheduled' &&
                appointment.rescheduledDate
                  ? appointment.rescheduledDate
                  : appointment.date;

              const displayTime =
                appointment.status === 'Rescheduled' &&
                appointment.rescheduledTime
                  ? appointment.rescheduledTime
                  : appointment.time;

              return (
                <div
                  key={appointment.id}
                  className={`p-4 rounded-xl bg-slate-950 border transition-all space-y-3 ${
                    isPending
                      ? 'border-amber-500/40 shadow-lg shadow-amber-950/10'
                      : 'border-slate-800/90'
                  }`}
                >

                  {/* MEMBER HEADER */}

                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div>

                      <div className="flex items-center gap-2 flex-wrap">

                        <span className="font-extrabold text-sm text-white flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4 text-emerald-400" />
                          {appointment.memberName ||
                            'Church Member'}
                        </span>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            appointment.status ===
                            'Pending'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : appointment.status ===
                                  'Confirmed'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : appointment.status ===
                                    'Rejected'
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                  : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                          }`}
                        >
                          {appointment.status}
                        </span>

                      </div>

                      <p className="text-[11px] text-slate-400 mt-1">
                        {appointment.memberEmail}
                      </p>

                      {appointment.memberPhone && (
                        <p className="text-[11px] text-slate-400">
                          📱 {appointment.memberPhone}
                        </p>
                      )}

                    </div>

                    <div className="text-right">

                      <p className="text-[10px] text-slate-500">
                        Requested
                      </p>

                      <p className="text-[10px] text-slate-400">
                        {new Date(
                          appointment.createdAt
                        ).toLocaleString()}
                      </p>

                    </div>

                  </div>

                  {/* APPOINTMENT DETAILS */}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">

                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">

                      <p className="text-[9px] text-slate-500 uppercase font-bold">
                        Appointment Type
                      </p>

                      <p className="text-xs text-amber-300 font-bold mt-0.5">
                        {appointment.type}
                      </p>

                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">

                      <p className="text-[9px] text-slate-500 uppercase font-bold">
                        Date
                      </p>

                      <p className="text-xs text-white font-bold mt-0.5">
                        {displayDate}
                      </p>

                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">

                      <p className="text-[9px] text-slate-500 uppercase font-bold">
                        Time
                      </p>

                      <p className="text-xs text-white font-bold mt-0.5">
                        {displayTime}
                      </p>

                    </div>

                  </div>

                  {/* MEMBER MESSAGE */}

                  {appointment.message && (
                    <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">

                      <p className="text-[10px] text-slate-500 font-bold mb-1">
                        MEMBER MESSAGE
                      </p>

                      <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                        {appointment.message}
                      </p>

                    </div>
                  )}

                  {/* ADMIN NOTE ALREADY SAVED */}

                  {appointment.adminNote && (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">

                      <p className="text-[10px] text-emerald-400 font-bold mb-1">
                        ADMIN NOTE
                      </p>

                      <p className="text-xs text-emerald-200 whitespace-pre-wrap">
                        {appointment.adminNote}
                      </p>

                    </div>
                  )}

                  {/* ADMIN NOTE INPUT */}

                  <textarea
                    value={note}
                    onChange={(e) =>
                      setAppointmentNoteMap(
                        (prev) => ({
                          ...prev,
                          [appointment.id]:
                            e.target.value,
                        })
                      )
                    }
                    placeholder="Add a note for this member..."
                    rows={2}
                    className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />

                  {/* RESCHEDULE */}

                  {isPending && (
                    <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-2">

                      <div className="flex items-center gap-1.5">

                        <RefreshCw className="w-3.5 h-3.5 text-blue-400" />

                        <span className="text-xs font-bold text-blue-300">
                          Reschedule Appointment
                        </span>

                      </div>

                      <div className="grid grid-cols-2 gap-2">

                        <input
                          type="date"
                          value={
                            rescheduleDateMap[
                              appointment.id
                            ] ||
                            appointment.date
                          }
                          onChange={(e) =>
                            setRescheduleDateMap(
                              (prev) => ({
                                ...prev,
                                [appointment.id]:
                                  e.target.value,
                              })
                            )
                          }
                          className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                        />

                        <input
                          type="time"
                          value={
                            rescheduleTimeMap[
                              appointment.id
                            ] ||
                            appointment.time
                          }
                          onChange={(e) =>
                            setRescheduleTimeMap(
                              (prev) => ({
                                ...prev,
                                [appointment.id]:
                                  e.target.value,
                              })
                            )
                          }
                          className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                        />

                      </div>

                    </div>
                  )}

                  {/* ADMIN ACTIONS */}

                  {isPending && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleAppointmentStatus(
                            appointment.id,
                            'Confirmed'
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >

                        <CheckCircle className="w-3.5 h-3.5" />

                        {isBusy
                          ? 'Saving...'
                          : 'Confirm'}

                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleRescheduleAppointment(
                            appointment
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >

                        <RefreshCw className="w-3.5 h-3.5" />

                        Reschedule

                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleAppointmentStatus(
                            appointment.id,
                            'Rejected'
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >

                        <XCircle className="w-3.5 h-3.5" />

                        Reject

                      </button>

                    </div>
                  )}

                  {/* RESCHEDULED INFORMATION */}

                  {appointment.status ===
                    'Rescheduled' && (
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30">

                      <div className="flex items-center gap-2">

                        <RefreshCw className="w-4 h-4 text-blue-400" />

                        <span className="text-xs font-bold text-blue-300">
                          Rescheduled Appointment
                        </span>

                      </div>

                      <p className="text-xs text-blue-100 mt-1">
                        {appointment.rescheduledDate ||
                          appointment.date}{' '}
                        at{' '}
                        {appointment.rescheduledTime ||
                          appointment.time}
                      </p>

                    </div>
                  )}

                  {/* CONFIRMED */}

                  {appointment.status ===
                    'Confirmed' && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">

                      <div className="flex items-center gap-2">

                        <CheckCircle className="w-4 h-4 text-emerald-400" />

                        <span className="text-xs font-bold text-emerald-300">
                          Appointment Confirmed
                        </span>

                      </div>

                      <p className="text-xs text-emerald-100 mt-1">
                        {appointment.date} at{' '}
                        {appointment.time}
                      </p>

                    </div>
                  )}

                  {/* REJECTED */}

                  {appointment.status ===
                    'Rejected' && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">

                      <div className="flex items-center gap-2">

                        <XCircle className="w-4 h-4 text-rose-400" />

                        <span className="text-xs font-bold text-rose-300">
                          Appointment Rejected
                        </span>

                      </div>

                    </div>
                  )}

                </div>
              );
            })}

          </div>
        )}

      </div>

      {/* ========================================================= */}
      {/* ================= PRAYER REQUESTS ======================= */}
      {/* ========================================================= */}

      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">

        <div className="flex items-center justify-between border-b border-slate-800 pb-3">

          <div className="flex items-center gap-2">

            <HeartHandshake className="w-5 h-5 text-rose-400" />

            <div>

              <h3 className="text-sm font-black text-white">
                Member Prayer Requests (Admin View)
              </h3>

              <p className="text-xs text-slate-400">
                Full member names and details visible
                to administrators
              </p>

            </div>

          </div>

          <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold text-xs border border-rose-500/30">
            {prayerRequests.length} Total
          </span>

        </div>

        {prayerRequests.length === 0 ? (
          <div className="p-6 text-center text-slate-500 text-xs">
            No member prayer requests logged yet.
          </div>
        ) : (
          <div className="space-y-3.5">

            {[...prayerRequests].sort((a, b) => {
                const aTime = a.createdAt ? new Date(a.createdAt).getTime() : Number(a.id.replace('prayer_', '')) || 0;
                const bTime = b.createdAt ? new Date(b.createdAt).getTime() : Number(b.id.replace('prayer_', '')) || 0;
                return bTime - aTime;
              }).map((req) => {

              const currentReplyText =
                replyTextMap[req.id] !== undefined
                  ? replyTextMap[req.id]
                  : req.pastorNote || '';

              return (
                <div
                  key={req.id}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 hover:border-slate-700 transition-all space-y-3"
                >

                  {/* HEADER */}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900 pb-2">

                    <div className="flex flex-wrap items-center gap-2">

                      <span className="font-extrabold text-sm text-amber-300 flex items-center gap-1.5">

                        <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />

                        {req.userName ||
                          req.memberName ||
                          'Church Member'}

                      </span>

                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold uppercase tracking-wider border border-slate-700">
                        {req.category || 'General'}
                      </span>

                      <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-300 text-[10px] font-bold border border-rose-500/30 flex items-center gap-1">

                        <Heart className="w-3 h-3 text-rose-400 fill-rose-400/40" />

                        {req.prayCount || 0} Prayed

                      </span>

                    </div>

                    <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0 font-medium">

                      <Clock className="w-3 h-3 text-slate-500" />

                      {new Date(
                        req.createdAt ||
                          req.date
                      ).toLocaleString()}

                    </span>

                  </div>

                  {/* PRAYER TITLE */}

                  <div className="space-y-1">

                    <h4 className="font-bold text-xs text-white leading-snug">
                      {req.title}
                    </h4>

                    {(req.description ||
                      req.prayerText) && (
                      <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80 whitespace-pre-wrap">
                        {req.description ||
                          req.prayerText}
                      </p>
                    )}

                  </div>

                  {/* MEMBER VOICE */}

                  {(req.voiceUrl ||
                    req.audioUrl) && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 space-y-1">

                      <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">

                        <span className="flex items-center gap-1">
                          <Mic className="w-3.5 h-3.5" />
                          Member Voice Prayer
                        </span>

                        <span>
                          {req.voiceDuration || ''}
                        </span>

                      </div>

                      <audio
                        controls
                        src={
                          req.voiceUrl ||
                          req.audioUrl
                        }
                        className="w-full h-8 rounded mt-1"
                        preload="none"
                      />

                    </div>
                  )}

                  {/* EXISTING REPLY */}

                  {(req.pastorNote ||
                    req.pastorReply) && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1.5">

                      <div className="flex items-center justify-between text-emerald-300 font-bold">

                        <span className="flex items-center gap-1.5">

                          <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />

                          <span>
                            Pastor/Admin Reply:
                          </span>

                        </span>

                        <div className="flex items-center gap-2">

                          {req.pastorReplyAt && (
                            <span className="text-[10px] text-emerald-400/80 font-normal">
                              {new Date(
                                req.pastorReplyAt
                              ).toLocaleString()}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteReply(
                                req.id
                              )
                            }
                            disabled={
                              savingReplyId ===
                              req.id
                            }
                            className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-bold transition-colors disabled:opacity-50"
                          >
                            Delete Reply
                          </button>

                        </div>

                      </div>

                      <p className="text-emerald-100 text-xs leading-relaxed whitespace-pre-wrap">
                        {req.pastorNote ||
                          req.pastorReply}
                      </p>

                      {req.pastorReplyBy && (
                        <p className="text-[10px] text-emerald-400/70 text-right italic font-semibold">
                          — {req.pastorReplyBy}
                        </p>
                      )}

                    </div>
                  )}

                  {/* REPLY BOX */}

                  <div className="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-2.5">

                    <div className="flex items-center justify-between text-xs font-bold text-emerald-400">

                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                        Write Pastor/Admin Reply
                      </span>

                      {saveSuccessMap[
                        req.id
                      ] ? (
                        <span className="text-[10px] text-emerald-300 font-bold flex items-center gap-1 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">

                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />

                          Reply Sent Successfully!

                        </span>
                      ) : req.pastorNote ||
                        req.pastorReply ? (
                        <span className="text-[10px] text-emerald-400/80 font-medium flex items-center gap-1">

                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />

                          Answered

                        </span>
                      ) : null}

                    </div>

                    {saveErrorMap[req.id] && (
                      <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-medium flex items-center gap-1.5">

                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />

                        <span>
                          {saveErrorMap[req.id]}
                        </span>

                      </div>
                    )}

                    <textarea
                      value={currentReplyText}
                      onChange={(e) =>
                        setReplyTextMap(
                          (prev) => ({
                            ...prev,
                            [req.id]:
                              e.target.value,
                          })
                        )
                      }
                      placeholder="Write Pastor/Admin Reply..."
                      rows={2}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">

                      <PastorVoiceReplyRecorder
                        requestId={req.id}
                        currentUser={currentUser}
                        onReplySaved={onRefresh}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleSaveReply(req)
                        }
                        disabled={
                          savingReplyId ===
                          req.id
                        }
                        className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-950/30 disabled:opacity-50 shrink-0"
                      >

                        <Send className="w-3.5 h-3.5" />

                        <span>
                          {savingReplyId === req.id
                            ? 'Sending...'
                            : 'Send Reply'}
                        </span>

                      </button>

                    </div>

                    {/* VOICE REPLY */}

                    {(req.pastorVoiceReplyUrl ||
                      req.adminVoiceReply?.voiceUrl) && (
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 mt-2">

                        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-300">

                          <span className="flex items-center gap-1">

                            <Mic className="w-3.5 h-3.5 text-emerald-400" />

                            Saved Pastor Voice Reply

                          </span>

                          <span className="text-[10px] text-emerald-400/80">
                            {req.pastorVoiceReplyDuration ||
                              req.adminVoiceReply
                                ?.duration ||
                              ''}
                          </span>

                        </div>

                        <audio
                          controls
                          src={
                            req.pastorVoiceReplyUrl ||
                            req.adminVoiceReply
                              ?.voiceUrl
                          }
                          className="w-full h-8 rounded mt-1"
                          preload="none"
                        />

                      </div>
                    )}

                  </div>

                  {/* STATUS AND DELETE */}

                  <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-900 gap-2">

                    <div className="flex items-center gap-2">

                      <span className="text-[11px] font-bold text-slate-400">
                        Status:
                      </span>

                      <select
                        value={
                          req.status ||
                          'Pending'
                        }
                        disabled={
                          statusUpdatingId ===
                          req.id
                        }
                        onChange={(e) =>
                          handleStatusChange(
                            req.id,
                            e.target
                              .value as PrayerRequest['status']
                          )
                        }
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
                      >

                        <option value="Pending">
                          Pending
                        </option>

                        <option value="In Prayer">
                          In Prayer
                        </option>

                        <option value="Prayed For">
                          Prayed For
                        </option>

                        <option value="Answered">
                          Answered
                        </option>

                      </select>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirmId(
                          req.id
                        )
                      }
                      disabled={
                        deletingId === req.id
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1 transition-colors disabled:opacity-50"
                    >

                      <Trash2 className="w-3.5 h-3.5" />

                      <span>Delete</span>

                    </button>

                  </div>

                </div>
              );
            })}

          </div>
        )}

      </div>

    </div>
  );
};
