import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  HeartHandshake,
  Lock,
  CheckCircle2,
  User as UserIcon,
  Loader2,
  Mic,
  Square,
  RotateCcw,
  Trash2,
  Volume2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { AppNotification, PrayerCategory, PrayerRequest, User } from '../../types';
import { StorageService } from '../../services/storage';
import { FirebaseStorageService } from '../../services/firebaseService';
import { FCMService } from '../../services/fcmService';

interface SubmitPrayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onSubmitted: () => void;
}

export const SubmitPrayerModal: React.FC<SubmitPrayerModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSubmitted,
}) => {
  const [memberName, setMemberName] = useState(currentUser?.name || '');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PrayerCategory>('Healing');
  const [requestType, setRequestType] = useState<'text' | 'voice'>('text');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (currentUser?.name) {
      setMemberName(currentUser.name);
    }
  }, [currentUser, isOpen]);

  // Cleanup on unmount or URL change
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  if (!isOpen) return null;

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setSignInError('');
    try {
      const user = await FirebaseStorageService.signInWithGoogle();
      setMemberName(user.name);
      onSubmitted();
    } catch (err: any) {
      console.error('Google Auth error in prayer modal:', err);
      setSignInError(err.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleStartRecording = async () => {
    setMicError(null);
    audioChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      let mimeType = '';
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported) {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        }
      }

      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());

        const blob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || 'audio/webm',
        });

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setAudioBlob(blob);
          setAudioUrl(url);
        } else {
          setMicError('No audio recorded. Please try again.');
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingTime(0);

      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.warn('[SubmitPrayerModal] Microphone device access notice:', err?.message || err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError(
          'Microphone permission denied. Please allow microphone access in your browser settings to record audio.'
        );
      } else if (
        err.name === 'NotFoundError' ||
        err.name === 'DevicesNotFoundError' ||
        err.message?.includes('Requested device not found') ||
        err.message?.includes('not found')
      ) {
        setMicError(
          'No microphone device detected on this hardware. Voice recording is optional — you can submit your written prayer request, or click below to test with a sample voice note.'
        );
      } else {
        setMicError(err.message || 'Failed to start voice recording. Please check your microphone connection.');
      }
    }
  };

  const handleGenerateDemoAudio = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) {
        setMicError('Web Audio API is not supported in this browser.');
        return;
      }
      const audioContext = new AudioCtx();
      const sampleRate = audioContext.sampleRate;
      const duration = 4;
      const buffer = audioContext.createBuffer(1, sampleRate * duration, sampleRate);
      const channelData = buffer.getChannelData(0);

      for (let i = 0; i < buffer.length; i++) {
        const t = i / sampleRate;
        const wave1 = Math.sin(2 * Math.PI * 261.63 * t);
        const wave2 = Math.sin(2 * Math.PI * 329.63 * t);
        const wave3 = Math.sin(2 * Math.PI * 392.00 * t);
        const env = Math.exp(-t * 0.7);
        channelData[i] = (wave1 + wave2 + wave3) * 0.15 * env;
      }

      // Convert AudioBuffer to WAV Blob
      const numOfChan = buffer.numberOfChannels;
      const length = buffer.length * numOfChan * 2 + 44;
      const out = new DataView(new ArrayBuffer(length));
      let channels: Float32Array[] = [buffer.getChannelData(0)];
      let pos = 0;

      function setUint16(data: number) {
        out.setUint16(pos, data, true);
        pos += 2;
      }
      function setUint32(data: number) {
        out.setUint32(pos, data, true);
        pos += 4;
      }

      setUint32(0x46464952); // "RIFF"
      setUint32(length - 8);
      setUint32(0x45564157); // "WAVE"
      setUint32(0x20746d66); // "fmt "
      setUint32(16);
      setUint16(1); // PCM
      setUint16(numOfChan);
      setUint32(sampleRate);
      setUint32(sampleRate * 2 * numOfChan);
      setUint16(numOfChan * 2);
      setUint16(16);
      setUint32(0x61746164); // "data"
      setUint32(length - pos - 4);

      let offset = 0;
      while (pos < length) {
        for (let i = 0; i < numOfChan; i++) {
          let sample = Math.max(-1, Math.min(1, channels[i][offset]));
          sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
          out.setInt16(pos, sample, true);
          pos += 2;
        }
        offset++;
      }

      const wavBlob = new Blob([out.buffer], { type: 'audio/wav' });
      const url = URL.createObjectURL(wavBlob);
      setAudioBlob(wavBlob);
      setAudioUrl(url);
      setRecordingTime(4);
      setMicError(null);
    } catch (e: any) {
      console.warn('[SubmitPrayerModal] Demo audio creation notice:', e);
      setMicError('Could not create demo audio tone.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleRemoveRecording = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    setMicError(null);
    setUploadProgress(null);
  };

  const handleRerecord = () => {
    handleRemoveRecording();
    handleStartRecording();
  };

  const resetVoiceState = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    setIsRecording(false);
    setMicError(null);
    setUploadProgress(null);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!title.trim()) {
      alert('Please enter a prayer title or subject.');
      return;
    }

    if (requestType === 'text' && !description.trim()) {
      alert('Please enter your written prayer message.');
      return;
    }

    if (requestType === 'voice') {
      if (!audioBlob && !isRecording) {
        setSubmitError('Please record or attach your voice prayer message before submitting.');
        return;
      }
    }

    if (isRecording) {
      handleStopRecording();
    }

    setIsSubmitting(true);
    setUploadProgress(null);

    try {
      const finalMemberName = memberName.trim() || currentUser?.name || 'Church Member';
      const finalTitle = title.trim();
      const finalDescription =
        description.trim() ||
        (requestType === 'voice' ? `[Voice Prayer Message] ${finalTitle}` : finalTitle);
      const requestId = `pray_${Date.now()}`;

      let voiceRecordingUrl: string | undefined = undefined;
      let voiceDurationStr: string | undefined = undefined;

      // Upload voice recording if request type is voice and user recorded audio
      if (requestType === 'voice' && audioBlob) {
        setUploadProgress(10);
        try {
          voiceRecordingUrl = await StorageService.uploadVoiceRecording(
            audioBlob,
            requestId,
            (progress) => setUploadProgress(progress)
          );
          voiceDurationStr = formatTimer(recordingTime);
          setUploadProgress(100);
        } catch (uploadErr: any) {
          console.error('[SubmitPrayerModal] Voice upload failed:', uploadErr);
          setSubmitError(
            `Voice recording upload failed: ${uploadErr?.message || 'Upload error'}. Please try submitting again.`
          );
          setIsSubmitting(false);
          setUploadProgress(null);
          return;
        }
      }

      const ownerId = currentUser?.id || 'usr_anon';
      const newRequest: PrayerRequest & { memberName?: string; prayerText?: string } = {
        id: requestId,
        userId: ownerId,
        memberUid: ownerId,
        userName: finalMemberName,
        memberName: finalMemberName,
        userRole: currentUser?.role || 'member',
        title: finalTitle,
        description: finalDescription,
        prayerText: finalDescription,
        category,
        isAnonymous,
        status: 'Pending',
        date: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        prayCount: 1,
        prayedUserIds: currentUser?.id ? [currentUser.id] : [],
        voiceUrl: voiceRecordingUrl,
        voiceDuration: voiceDurationStr,
        voiceDurationSeconds: audioBlob ? recordingTime : undefined,
      };

      await StorageService.addPrayerRequest(newRequest);

      // Trigger FCM Push & App Notification to Admin
      try {
        await FCMService.sendAdminPrayerNotification({
          memberName: finalMemberName,
          hasVoice: !!audioBlob,
          hasText: !!finalDescription,
          requestId,
        });
      } catch (e) {
        console.warn('[SubmitPrayerModal] Could not send push notification to admin:', e);
      }

      setSubmitted(true);

      setTimeout(() => {
        setSubmitted(false);
        setTitle('');
        setDescription('');
        resetVoiceState();
        setIsSubmitting(false);
        onSubmitted();
        onClose();
      }, 1800);
    } catch (err: any) {
      console.error('[SubmitPrayerModal] ERROR during prayer request submission:', err);
      const errMsg =
        err?.message || 'Failed to submit prayer request. Please check your connection.';
      setSubmitError(errMsg);
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto pb-20 sm:pb-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-md bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 my-auto max-h-[85vh] sm:max-h-[90vh] overflow-y-auto scrollbar-thin">
        <button
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition-colors disabled:opacity-50 z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5 pr-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto mb-2">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">Submit Prayer Request</h3>
          <p className="text-xs text-slate-400 mt-1 leading-snug">
            Pastor Naresh & the intercessory prayer team will pray over your request
          </p>
        </div>

        {submitError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
            <strong className="font-bold text-rose-300">Error: </strong> {submitError}
            <p className="mt-1 text-[11px] text-rose-200">
              Your written message and recorded voice prayer are preserved so you can try submitting again.
            </p>
          </div>
        )}

        {submitted ? (
          <div className="text-center py-10 space-y-3" id="submission-success-banner">
            <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto animate-bounce" />
            <h4 className="text-lg font-black text-white">Prayer Request Received!</h4>
            <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
              Thank you, <strong className="text-amber-300">{memberName || 'Brother/Sister'}</strong>. Your prayer request has been sent to Pastor Naresh and stored securely.
            </p>
          </div>
        ) : !currentUser ? (
          <div className="space-y-4 py-3">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-slate-200 text-xs space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Member Sign-In Required</span>
              </div>
              <p className="leading-relaxed font-bold text-amber-200">
                Please sign in with Google to submit prayer requests.
              </p>
            </div>

            {signInError && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-200 text-xs">
                {signInError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs shadow-xl flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
              id="btn-modal-google-signin"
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
                  <span>Sign In with Google to Submit Prayer</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Request Type Selector */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setRequestType('text');
                  setSubmitError(null);
                }}
                className={`py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                  requestType === 'text'
                    ? 'bg-emerald-500 text-slate-950 shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                id="tab-select-text-prayer"
              >
                <FileText className="w-4 h-4" />
                <span>Text Prayer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRequestType('voice');
                  setSubmitError(null);
                }}
                className={`py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                  requestType === 'voice'
                    ? 'bg-teal-500 text-slate-950 shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                id="tab-select-voice-prayer"
              >
                <Mic className="w-4 h-4" />
                <span>Voice Prayer</span>
              </button>
            </div>

            {/* Member Name Input */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
                Member Name *
              </label>
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Your Full Name"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
                id="input-prayer-member-name"
              />
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Prayer Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PrayerCategory)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
              >
                <option value="Healing">Healing & Health</option>
                <option value="Family">Family & Relationships</option>
                <option value="Financial">Financial & Job Provision</option>
                <option value="Guidance">Guidance & Wisdom</option>
                <option value="Thanksgiving">Thanksgiving & Praise</option>
                <option value="General">General Prayer Request</option>
              </select>
            </div>

            {/* Prayer Title */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Prayer Title / Subject *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pray for my mother's complete healing"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
                id="input-prayer-title"
              />
            </div>

            {/* Text Mode: Written Prayer Message */}
            {requestType === 'text' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Prayer Message *
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  required
                  placeholder="Share your prayer needs or praise report so Pastor Naresh can pray for you..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium resize-none"
                  id="input-prayer-description"
                ></textarea>
              </div>
            )}

            {/* Voice Mode: Voice Recording Section */}
            {requestType === 'voice' && (
              <div className="space-y-3">
                <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-950/80 border border-teal-500/30">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                      <Mic className="w-4 h-4 text-teal-400" />
                      Voice Prayer Recording *
                    </label>
                    <span className="text-[10px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      Required *
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Record your voice prayer message for Pastor Naresh & the intercessors.
                  </p>

                  {/* Mic error message */}
                  {micError && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                        <span className="leading-relaxed">{micError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleGenerateDemoAudio}
                        className="mt-1 w-full py-1.5 px-3 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/40 text-teal-300 font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-teal-400" />
                        <span>Attach Sample Voice Note (For Testing)</span>
                      </button>
                    </div>
                  )}

                  {/* Active Recording View */}
                  {isRecording ? (
                    <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/60 flex flex-col sm:flex-row items-center justify-between gap-3 animate-pulse">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex items-center justify-center">
                          <span className="w-3.5 h-3.5 rounded-full bg-rose-500 animate-ping absolute"></span>
                          <span className="w-3.5 h-3.5 rounded-full bg-rose-500 relative"></span>
                        </div>
                        <div>
                          <span className="text-xs font-black text-rose-300 uppercase tracking-wider block">
                            Recording Active...
                          </span>
                          <span className="text-xs font-mono font-bold text-white">
                            {formatTimer(recordingTime)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleStopRecording}
                        className="w-full sm:w-auto px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/30 transition-all shrink-0"
                        id="btn-stop-recording"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop Recording</span>
                      </button>
                    </div>
                  ) : audioUrl ? (
                    /* Recorded Audio Playback View */
                    <div className="p-3 rounded-xl bg-slate-900 border border-teal-500/40 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-teal-300 font-bold">
                        <span className="flex items-center gap-1.5">
                          <Volume2 className="w-4 h-4 text-teal-400" />
                          Voice Recording ({formatTimer(recordingTime)})
                        </span>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30 font-extrabold">
                          Ready
                        </span>
                      </div>

                      {/* HTML5 Audio Player */}
                      <audio controls src={audioUrl} className="w-full h-9 rounded-lg" />

                      {/* Action buttons: Re-record and Remove */}
                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={handleRerecord}
                          disabled={isSubmitting}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center gap-1 transition-colors disabled:opacity-50"
                          id="btn-rerecord-voice"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Re-record</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveRecording}
                          disabled={isSubmitting}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-xs flex items-center gap-1 transition-colors disabled:opacity-50"
                          id="btn-remove-voice"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Initial Start Recording Button */
                    <button
                      type="button"
                      onClick={handleStartRecording}
                      disabled={isSubmitting}
                      className="w-full py-2.5 px-4 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/40 text-teal-300 font-extrabold text-xs flex items-center justify-center gap-2 transition-all group disabled:opacity-50"
                      id="btn-start-recording"
                    >
                      <div className="w-6 h-6 rounded-full bg-teal-500/30 text-teal-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Mic className="w-3.5 h-3.5" />
                      </div>
                      <span>🎙 Start Voice Recording</span>
                    </button>
                  )}

                  {/* SINGLE Upload Progress Component inside Voice Section */}
                  {uploadProgress !== null && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-800">
                      <div className="flex justify-between items-center text-[11px] font-bold text-teal-300">
                        <span className="flex items-center gap-1.5">
                          {uploadProgress < 100 ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                          {uploadProgress < 100
                            ? 'Uploading voice prayer to Firebase Storage...'
                            : 'Upload complete!'}
                        </span>
                        <span className="font-mono">{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-teal-500/30">
                        <div
                          className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional Written Notes (Voice mode) */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Additional Written Notes (Optional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="Any extra context or written notes for Pastor Naresh..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-teal-500 font-medium resize-none"
                    id="input-prayer-description-voice-notes"
                  ></textarea>
                </div>
              </div>
            )}

            {/* Anonymous Toggle Option */}
            <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 cursor-pointer hover:border-slate-600 transition-colors">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-900"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-200">Hide my name from public members</span>
                <p className="text-[10px] text-slate-400">Pastor Naresh & Admins will always see your real name for intercessory care.</p>
              </div>
            </label>

            {/* Confidential & Private Badge (Always Active for Member & Admin) */}
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/40 text-xs">
              <Lock className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="font-bold text-white flex items-center gap-1.5">
                  Strictly Confidential & Private
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                    ACTIVE
                  </span>
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Only Pastor Naresh & Admin can view your name & prayer request.
                </p>
              </div>
            </div>

            {/* Submit Prayer Request Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-98"
              id="btn-submit-prayer-request"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>
                    {uploadProgress !== null && uploadProgress < 100
                      ? 'Uploading Voice...'
                      : 'Submitting Prayer Request...'}
                  </span>
                </>
              ) : (
                <>
                  <HeartHandshake className="w-4 h-4" />
                  <span>Submit Prayer Request</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
