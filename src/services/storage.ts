import { Announcement, AppNotification, ChurchEvent, Meeting, PrayerRequest, Sermon, User } from '../types';
import { FirebaseStorageService } from './firebaseService';

const KEYS = {
  CURRENT_USER: 'tejomahima_v4_current_user',
  THEME: 'tejomahima_v4_theme',
  VIEW_MODE: 'tejomahima_v4_view_mode',
};

export class StorageService {
  // Theme
  static getTheme(): 'dark' | 'light' {
    return (localStorage.getItem(KEYS.THEME) as 'dark' | 'light') || 'light';
  }

  static setTheme(theme: 'dark' | 'light') {
    localStorage.setItem(KEYS.THEME, theme);
  }

  // View Mode
  static getViewMode(): 'phone' | 'fluid' {
    return (localStorage.getItem(KEYS.VIEW_MODE) as 'phone' | 'fluid') || 'fluid';
  }

  static setViewMode(mode: 'phone' | 'fluid') {
    localStorage.setItem(KEYS.VIEW_MODE, mode);
  }

  // Current Auth User
  static getCurrentUser(): User | null {
    const data = localStorage.getItem(KEYS.CURRENT_USER);
    if (!data) {
      return null;
    }
    try {
      const parsed = JSON.parse(data);
      // Clear legacy hardcoded admin mock user if present
      if (parsed?.id === 'usr_admin' && parsed?.email === 'pastor@tejomahimapratyakshatha.org' && !parsed?.isRealAuth) {
        localStorage.removeItem(KEYS.CURRENT_USER);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  static setCurrentUser(user: User | null) {
    if (user) {
      localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(KEYS.CURRENT_USER);
    }
  }

  // Users List
  static async getUsersAsync(): Promise<User[]> {
    return FirebaseStorageService.getUsers();
  }

  static getUsers(): User[] {
    return [];
  }

  static addUser(user: User) {
    FirebaseStorageService.addUser(user);
  }

  static updateUser(user: User) {
    FirebaseStorageService.updateUser(user);
    const currentUser = this.getCurrentUser();
    if (currentUser && currentUser.id === user.id) {
      this.setCurrentUser({ ...currentUser, ...user });
    }
  }

  static updateUserRole(userId: string, role: 'admin' | 'pastor' | 'member') {
    FirebaseStorageService.updateUserRole(userId, role);
    const currentUser = this.getCurrentUser();
    if (currentUser && currentUser.id === userId) {
      this.setCurrentUser({ ...currentUser, role });
    }
  }

  static updateUserDepartment(userId: string, department: User['department']) {
    FirebaseStorageService.updateUserDepartment(userId, department);
    const currentUser = this.getCurrentUser();
    if (currentUser && currentUser.id === userId) {
      this.setCurrentUser({ ...currentUser, department });
    }
  }

  static deleteUser(id: string) {
    FirebaseStorageService.deleteUser(id);
  }

  // Announcements
  static getAnnouncements(): Announcement[] {
    return [];
  }

  static addAnnouncement(announcement: Announcement) {
    FirebaseStorageService.addAnnouncement(announcement);
  }

  static updateAnnouncement(announcement: Announcement) {
    FirebaseStorageService.updateAnnouncement(announcement);
  }

  static deleteAnnouncement(id: string) {
    FirebaseStorageService.deleteAnnouncement(id);
  }

  // Sermons & Live Stream
  static subscribeToLiveStream(callback: (stream: import('../types').LiveStream | null) => void) {
    return FirebaseStorageService.subscribeToLiveStream(callback);
  }

  static updateLiveStream(youtubeId: string, title?: string, speaker?: string, description?: string) {
    FirebaseStorageService.updateLiveStream(youtubeId, title, speaker, description);
  }

  static endLiveStream() {
    FirebaseStorageService.endLiveStream();
  }

  static getSermons(): Sermon[] {
    return [];
  }

  static addSermon(sermon: Sermon) {
    FirebaseStorageService.addSermon(sermon);
  }

  static updateSermon(sermon: Sermon) {
    FirebaseStorageService.updateSermon(sermon);
  }

  static updateLiveSermonUrl(youtubeId: string) {
    FirebaseStorageService.updateLiveStream(youtubeId);
  }

  static deleteSermon(id: string) {
    FirebaseStorageService.deleteSermon(id);
  }

  // Meetings
  static getMeetings(): Meeting[] {
    return [];
  }

  static addMeeting(meeting: Meeting) {
    FirebaseStorageService.addMeeting(meeting);
  }

  static updateMeeting(meeting: Meeting) {
    FirebaseStorageService.updateMeeting(meeting);
  }

  static updateMeetingStatus(meetingId: string, status: 'upcoming' | 'live' | 'ended') {
    FirebaseStorageService.updateMeetingStatus(meetingId, status);
  }

  static toggleMeetingReminder(meetingId: string, userId: string): boolean {
    FirebaseStorageService.toggleMeetingReminder(meetingId, userId);
    return true;
  }

  static deleteMeeting(id: string) {
    FirebaseStorageService.deleteMeeting(id);
  }

  // Meeting PIN & Attendance
  static subscribeMeetingPin(callback: (pin: string) => void) {
    return FirebaseStorageService.subscribeMeetingPin(callback);
  }

  static async getMeetingPin(): Promise<string> {
    return FirebaseStorageService.getMeetingPin();
  }

  static async updateMeetingPin(pin: string, updatedBy?: string) {
    return FirebaseStorageService.updateMeetingPin(pin, updatedBy);
  }

  static async recordMeetingAttendance(memberName: string, userId?: string, role?: string) {
    return FirebaseStorageService.recordMeetingAttendance(memberName, userId, role);
  }

  static subscribeMeetingAttendance(callback: (logs: import('../types').MeetingAttendance[]) => void) {
    return FirebaseStorageService.subscribeMeetingAttendance(callback);
  }

  // Prayer Requests
  static async getPrayerRequestsAsync(): Promise<PrayerRequest[]> {
    return FirebaseStorageService.getPrayerRequests();
  }

  static getPrayerRequests(): PrayerRequest[] {
    return [];
  }

  static async addPrayerRequest(request: PrayerRequest): Promise<void> {
    return FirebaseStorageService.addPrayerRequest(request);
  }

  static async updatePrayerRequest(requestOrId: PrayerRequest | string, updates?: Partial<PrayerRequest>): Promise<void> {
    if (typeof requestOrId === 'string') {
      if (updates) {
        return FirebaseStorageService.updatePrayerStatus(
          requestOrId,
          updates.status || 'Pending',
          updates.pastorNote
        );
      }
    } else {
      return FirebaseStorageService.updatePrayerRequest(requestOrId);
    }
  }

  static async togglePrayForRequest(requestId: string, userId: string): Promise<void> {
    return FirebaseStorageService.togglePrayForRequest(requestId, userId);
  }

  static async updatePrayerStatus(id: string, status: PrayerRequest['status'], pastorNote?: string, pastorReplyBy?: string): Promise<void> {
    return FirebaseStorageService.updatePrayerStatus(id, status, pastorNote, pastorReplyBy);
  }

  static async deletePrayerRequest(id: string): Promise<void> {
    return FirebaseStorageService.deletePrayerRequest(id);
  }

  static async deletePastorReply(id: string): Promise<void> {
    return FirebaseStorageService.deletePastorReply(id);
  }

  static async uploadVoiceRecording(
    audioBlob: Blob,
    requestId: string,
    onProgress?: (progress: number) => void
  ): Promise<string> {
    return FirebaseStorageService.uploadVoiceRecording(audioBlob, requestId, onProgress);
  }

  static async uploadAdminVoiceReply(
    audioBlob: Blob,
    requestId: string,
    onProgress?: (progress: number) => void
  ): Promise<string> {
    return FirebaseStorageService.uploadAdminVoiceReply(audioBlob, requestId, onProgress);
  }

  static async saveAdminVoiceReply(
    requestId: string,
    reply: import('../types').AdminVoiceReply
  ): Promise<void> {
    return FirebaseStorageService.saveAdminVoiceReply(requestId, reply);
  }

  static async deleteVoiceRecording(
    requestId: string,
    target: 'member' | 'admin_reply' | 'both'
  ): Promise<void> {
    return FirebaseStorageService.deleteVoiceRecording(requestId, target);
  }

  static async getVoiceRetentionSettings(): Promise<import('../types').VoiceRetentionSettings> {
    return FirebaseStorageService.getVoiceRetentionSettings();
  }

  static subscribeVoiceRetentionSettings(callback: (s: import('../types').VoiceRetentionSettings) => void) {
    return FirebaseStorageService.subscribeVoiceRetentionSettings(callback);
  }

  static async updateVoiceRetentionSettings(settings: import('../types').VoiceRetentionSettings): Promise<void> {
    return FirebaseStorageService.updateVoiceRetentionSettings(settings);
  }

  static async cleanupExpiredVoiceRecordings(customDays?: number): Promise<{ deletedCount: number }> {
    return FirebaseStorageService.cleanupExpiredVoiceRecordings(customDays);
  }

  // Events
  static getEvents(): ChurchEvent[] {
    return [];
  }

  static addEvent(event: ChurchEvent) {
    FirebaseStorageService.addEvent(event);
  }

  static updateEvent(event: ChurchEvent) {
    FirebaseStorageService.updateEvent(event);
  }

  static toggleEventRSVP(eventId: string, userId: string) {
    FirebaseStorageService.toggleEventRSVP(eventId, userId);
  }

  static deleteEvent(id: string) {
    FirebaseStorageService.deleteEvent(id);
  }

  // Notifications
  static getNotifications(): AppNotification[] {
    return [];
  }

  static addNotification(notification: AppNotification) {
    FirebaseStorageService.addNotification(notification);
  }

  static updateNotification(notification: AppNotification) {
    FirebaseStorageService.updateNotification(notification);
  }

  static deleteNotification(id: string) {
    FirebaseStorageService.deleteNotification(id);
  }

  static markAllNotificationsRead() {
    FirebaseStorageService.markAllNotificationsRead();
  }

  // Live Worship Chat
  static subscribeLiveChat(streamOrVideoId: string, callback: (messages: import('../types').LiveChatMessage[]) => void) {
    return FirebaseStorageService.subscribeLiveChat(streamOrVideoId, callback);
  }

  static addLiveChatMessage(message: import('../types').LiveChatMessage) {
    FirebaseStorageService.addLiveChatMessage(message);
  }

  static deleteLiveChatMessage(id: string) {
    FirebaseStorageService.deleteLiveChatMessage(id);
  }
}

