export type UserRole = 'admin' | 'pastor' | 'member';

export type MinistryDepartment =
  | 'Pastoral Care'
  | 'Worship & Choir'
  | 'Youth & Children'
  | 'Media & Tech'
  | 'Intercessory Prayer'
  | 'Hospitality & Ushering'
  | 'Community Outreach'
  | 'General';

export interface User {
  id: string;
  uid?: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  photoURL?: string;
  phone?: string;
  department?: MinistryDepartment;
  joinedDate: string;
  createdAt?: string;
  lastLogin?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'General' | 'Worship' | 'Youth' | 'Outreach' | 'Urgent';
  date: string;
  author: string;
  isImportant?: boolean;
}

export interface BibleVerse {
  reference: string;
  text: string;
  translation: string;
  devotionalInsight: string;
  theme: string;
}

export interface LiveStream {
  id: string;
  title: string;
  speaker: string;
  youtubeId: string;
  isLive: boolean;
  category?: string;
  description?: string;
  updatedAt?: string;
  startedAt?: string;
}

export interface Sermon {
  id: string;
  title: string;
  speaker: string;
  date: string;
  duration: string;
  youtubeId: string;
  category: string;
  description: string;
  notes?: string[];
  thumbnailUrl?: string;
  isLive?: boolean;
}

export interface Meeting {
  id: string;
  title: string;
  description: string;
  roomName: string;
  jitsiRoomName?: string;
  meetingUrl: string;
  jitsiUrl?: string;
  scheduledTime: string;
  durationMinutes: number;
  hostName: string;
  hostRole: UserRole;
  targetGroup: string;
  status: 'upcoming' | 'live' | 'ended';
  participantsCount?: number;
  reminderUserIds?: string[];
}

export type PrayerCategory =
  | 'Healing'
  | 'Family'
  | 'Financial'
  | 'Guidance'
  | 'Thanksgiving'
  | 'General';

export type PrayerStatus =
  | 'Pending'
  | 'In Prayer'
  | 'Prayed For'
  | 'Answered';

export interface AdminVoiceReply {
  voiceUrl: string;
  storagePath?: string;
  duration: string;
  durationSeconds?: number;
  createdAt: string;
  createdBy: string;
  adminName: string;
  adminId: string;
}

export interface PrayerRequest {
  id: string;
  userId: string;
  memberUid?: string;
  userName: string;
  memberName?: string;
  userRole: UserRole;
  title: string;
  description: string;
  prayerText?: string;
  category: PrayerCategory;
  type?: 'text' | 'voice';
  isAnonymous: boolean;
  status: PrayerStatus;
  date: string;
  createdAt?: string;
  updatedAt?: string;
  prayCount: number;
  prayedUserIds?: string[];

  // Member Voice Recording
  voiceUrl?: string;
  audioUrl?: string;
  voiceStoragePath?: string;
  audioStoragePath?: string;
  voiceDuration?: string;
  voiceDurationSeconds?: number;

  // Pastor/Admin Reply (Text)
  pastorNote?: string;
  pastorReply?: string;
  pastorReplyAt?: string;
  pastorReplyBy?: string;

  // Pastor/Admin Reply (Voice)
  pastorVoiceReplyUrl?: string;
  pastorVoiceReplyStoragePath?: string;
  pastorVoiceReplyAt?: string;
  pastorVoiceReplyBy?: string;
  pastorVoiceReplyDuration?: string;
  adminVoiceReply?: AdminVoiceReply;
}

export interface VoiceRecordItem {
  id: string;
  requestId: string;
  requestTitle: string;
  category: PrayerCategory;
  memberName: string;
  memberUserId: string;
  type: 'member_prayer' | 'admin_reply';
  voiceUrl: string;
  storagePath?: string;
  duration: string;
  createdAt: string;
  createdBy: string;
}

export interface VoiceRetentionSettings {
  retentionDays: number;
  updatedAt: string;
  updatedBy?: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category:
    | 'Worship'
    | 'Youth'
    | 'Community'
    | 'Conference'
    | 'Bible Study';
  imageUrl: string;
  registeredUserIds: string[];
  capacity?: number;
  speaker?: string;
}

/* =========================================================
   APPOINTMENTS
   ========================================================= */

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Rejected'
  | 'Rescheduled';

export type AppointmentType =
  | 'Pastor Meeting'
  | 'Prayer & Counseling'
  | 'Bible Study'
  | 'Family Counseling'
  | 'Other';

export interface Appointment {
  id: string;

  // Member information
  userId: string;
  memberUid?: string;
  memberName: string;
  memberEmail: string;
  memberPhone?: string;

  // Appointment details
  type: AppointmentType;
  date: string;
  time: string;
  message?: string;

  // Admin management
  status: AppointmentStatus;
  adminNote?: string;
  rescheduledDate?: string;
  rescheduledTime?: string;

  // Timestamps
  createdAt: string;
  updatedAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'event' | 'meeting' | 'announcement' | 'prayer' | 'live';
  isRead: boolean;
  linkTab?:
    | 'dashboard'
    | 'live'
    | 'meetings'
    | 'prayers'
    | 'events'
    | 'admin';
  targetRole?: 'admin' | 'all' | string;
}

export interface ChurchStats {
  totalMembers: number;
  activePrayers: number;
  upcomingEvents: number;
  weeklySermonViews: number;
}

export interface MeetingAttendance {
  id: string;
  memberName: string;
  userId?: string;
  joinTime: string;
  meetingRoom: string;
  role?: string;
}

export interface MeetingConfig {
  pin: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface LiveChatMessage {
  id: string;
  streamOrVideoId: string;
  user: string;
  userId?: string;
  userRole?: UserRole;
  userAvatar?: string;
  text: string;
  time: string;
  createdAt: string;
  likesCount?: number;
  likedUserIds?: string[];
}