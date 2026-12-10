import React, { useState } from 'react';
import {
  CalendarDays,
  Clock,
  MessageSquare,
  ChevronLeft,
  CheckCircle2,
  Send,
  Loader2,
} from 'lucide-react';
import { AppointmentType, User } from '../../types';
import { FirebaseStorageService } from '../../services/firebaseService';

interface AppointmentViewProps {
  currentUser: User | null;
  onBack: () => void;
}

const APPOINTMENT_TYPES: AppointmentType[] = [
  'Pastor Meeting',
  'Prayer & Counseling',
  'Bible Study',
  'Family Counseling',
  'Other',
];

export const AppointmentView: React.FC<AppointmentViewProps> = ({
  currentUser,
  onBack,
}) => {
  const [type, setType] = useState<AppointmentType>('Pastor Meeting');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setError('Please sign in with Google before requesting an appointment.');
      return;
    }

    if (!date || !time) {
      setError('Please select both a date and time.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await FirebaseStorageService.createAppointment({
        userId: currentUser.id,
        memberUid: currentUser.uid,
        memberName: currentUser.name,
        memberEmail: currentUser.email,
        memberPhone: currentUser.phone,
        type,
        date,
        time,
        message: message.trim(),
        status: 'Pending',
        createdAt: new Date().toISOString(),
      });

      setSubmitted(true);
    } catch (err) {
      console.error('Failed to create appointment:', err);
      setError(
        'Unable to send your appointment request. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="w-full min-h-full px-4 py-6 text-white animate-fade-in">
        <div className="max-w-lg mx-auto">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-amber-300 hover:text-amber-200 text-sm font-bold mb-6"
          >
            <ChevronLeft className="w-5 h-5" />
            Back
          </button>

          <div className="bg-slate-900/95 border-2 border-emerald-500/40 rounded-3xl p-7 text-center shadow-2xl">
            <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500/15 border-2 border-emerald-400/50 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            </div>

            <h1 className="text-2xl font-black text-white mb-3">
              Appointment Request Sent
            </h1>

            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              Your appointment request has been sent to the church admin.
              You will be notified when your appointment is confirmed.
            </p>

            <div className="bg-slate-950/70 rounded-2xl border border-amber-500/20 p-4 text-left space-y-2 mb-6">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400 text-sm">Type</span>
                <span className="text-amber-300 text-sm font-bold text-right">
                  {type}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400 text-sm">Date</span>
                <span className="text-white text-sm font-semibold">
                  {date}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400 text-sm">Time</span>
                <span className="text-white text-sm font-semibold">
                  {time}
                </span>
              </div>
            </div>

            <button
              onClick={onBack}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 font-black shadow-lg active:scale-95 transition-all"
            >
              Return to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-full px-4 py-5 text-white animate-fade-in pb-28">
      <div className="max-w-lg mx-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-amber-300 hover:text-amber-200 text-sm font-bold mb-5"
        >
          <ChevronLeft className="w-5 h-5" />
          Back
        </button>

        <div className="bg-slate-900/95 border-2 border-amber-500/30 rounded-3xl p-5 sm:p-6 shadow-2xl">
          <div className="text-center mb-6">
            <div className="mx-auto w-16 h-16 rounded-full bg-amber-500/15 border-2 border-amber-400/40 flex items-center justify-center mb-3">
              <CalendarDays className="w-8 h-8 text-amber-400" />
            </div>

            <h1 className="text-2xl font-black text-white">
              Book an Appointment
            </h1>

            <p className="text-sm text-slate-400 mt-2">
              Request a meeting with our church team.
            </p>
          </div>

          {!currentUser && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
              Please sign in with Google before requesting an appointment.
            </div>
          )}

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Appointment Type */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-amber-300 mb-2">
                Appointment Type
              </label>

              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as AppointmentType)
                }
                className="w-full rounded-2xl bg-slate-950 border border-slate-700 text-white px-4 py-3.5 outline-none focus:border-amber-400 transition-colors"
              >
                {APPOINTMENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-amber-300 mb-2">
                Preferred Date
              </label>

              <div className="relative">
                <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-400 pointer-events-none" />

                <input
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-2xl bg-slate-950 border border-slate-700 text-white px-12 py-3.5 outline-none focus:border-amber-400 transition-colors"
                  required
                />
              </div>
            </div>

            {/* Time */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-amber-300 mb-2">
                Preferred Time
              </label>

              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-400 pointer-events-none" />

                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-2xl bg-slate-950 border border-slate-700 text-white px-12 py-3.5 outline-none focus:border-amber-400 transition-colors"
                  required
                />
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-amber-300 mb-2">
                Message / Reason
              </label>

              <div className="relative">
                <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-amber-400" />

                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder="Tell us briefly what you would like to discuss..."
                  className="w-full rounded-2xl bg-slate-950 border border-slate-700 text-white px-12 py-3.5 outline-none focus:border-amber-400 transition-colors resize-none placeholder:text-slate-600"
                />
              </div>

              <div className="text-right text-[10px] text-slate-500 mt-1">
                {message.length}/500
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting || !currentUser}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black shadow-xl shadow-amber-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sending Request...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Request Appointment
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};