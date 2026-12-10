import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, RotateCcw, Send, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { User } from '../../types';
import { StorageService } from '../../services/storage';

interface PastorVoiceReplyRecorderProps {
  requestId: string;
  currentUser: User | null;
  onReplySaved: () => void;
}

export const PastorVoiceReplyRecorder: React.FC<PastorVoiceReplyRecorderProps> = ({
  requestId,
  currentUser,
  onReplySaved,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartRecording = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4',
      });

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
      };

      recorder.start(100);
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('[PastorVoiceReplyRecorder] Microphone access error:', err);
      setErrorMsg('Microphone access denied or unavailable: ' + (err.message || 'Please check mic permissions'));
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

  const handleReset = () => {
    handleStopRecording();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    setIsPlaying(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadProgress(null);
  };

  const togglePlayback = () => {
    if (!audioPlayerRef.current) return;
    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSendVoiceReply = async () => {
    if (!audioBlob) {
      setErrorMsg('Please record a voice reply first.');
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadProgress(10);

    try {
      // Step 1: Upload audio blob to Firebase Storage
      const downloadUrl = await StorageService.uploadAdminVoiceReply(
        audioBlob,
        requestId,
        (progress) => setUploadProgress(progress)
      );

      setUploadProgress(90);

      const pastorName = currentUser?.name || 'Pastor';
      const pastorId = currentUser?.id || 'admin';
      const durationStr = formatTime(recordingTime);

      const replyData = {
        id: `reply_${Date.now()}`,
        requestId,
        adminName: pastorName,
        adminId: pastorId,
        createdBy: pastorName,
        voiceUrl: downloadUrl,
        storagePath: `prayer_replies/${requestId}_admin_reply.webm`,
        duration: durationStr,
        createdAt: new Date().toISOString(),
      };

      // Step 2: Write metadata to Firestore prayer request document
      await StorageService.saveAdminVoiceReply(requestId, replyData);

      setUploadProgress(100);
      setSuccessMsg('Pastor voice reply sent & saved!');

      setTimeout(() => {
        handleReset();
        setIsOpen(false);
        onReplySaved();
      }, 1500);
    } catch (err: any) {
      console.error('[PastorVoiceReplyRecorder] Error saving pastor voice reply:', err);
      setErrorMsg(`Failed to save voice reply: ${err?.message || 'Storage error'}`);
      setUploadProgress(null);
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-teal-500/20 text-teal-300 hover:bg-teal-500/30 border border-teal-500/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
        id={`btn-open-voice-reply-${requestId}`}
      >
        <Mic className="w-3.5 h-3.5 text-teal-400" />
        <span>Record Pastor Voice Reply</span>
      </button>
    );
  }

  return (
    <div className="p-3 rounded-2xl bg-slate-950 border border-teal-500/40 space-y-3 mt-2 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <span className="text-xs font-black text-teal-300 flex items-center gap-1.5 uppercase tracking-wider">
          <Mic className="w-4 h-4 text-teal-400" />
          Pastor Voice Reply Recorder
        </span>
        <button
          onClick={() => {
            handleReset();
            setIsOpen(false);
          }}
          className="text-slate-500 hover:text-slate-300 text-xs font-bold px-2 py-0.5"
        >
          Cancel
        </button>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Recording & Controls View */}
      <div className="flex flex-col items-center justify-center space-y-3 py-1">
        {isRecording ? (
          <div className="flex flex-col items-center space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
              <span className="text-lg font-black text-white font-mono">{formatTime(recordingTime)}</span>
            </div>
            <button
              onClick={handleStopRecording}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Stop Recording</span>
            </button>
          </div>
        ) : audioUrl ? (
          <div className="w-full space-y-3">
            <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-xl border border-slate-800">
              <button
                onClick={togglePlayback}
                className="p-2 rounded-lg bg-teal-500 text-slate-950 hover:bg-teal-400 transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
              </button>
              <span className="text-xs font-mono font-bold text-teal-300">{formatTime(recordingTime)}</span>
              <button
                onClick={handleReset}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Re-record"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <audio
              ref={audioPlayerRef}
              src={audioUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />

            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-bold text-teal-300">
                  <span>Uploading audio to Storage...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-400 h-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              onClick={handleSendVoiceReply}
              disabled={isUploading}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Sending Voice Reply...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Voice Reply</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <button
            onClick={handleStartRecording}
            className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all"
          >
            <Mic className="w-4 h-4" />
            <span>Start Recording Voice Reply</span>
          </button>
        )}
      </div>
    </div>
  );
};
