import { doc, setDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { AppNotification } from '../types';
import { FirebaseStorageService } from './firebaseService';

export class FCMService {
  private static tokenKey = 'tmp_church_fcm_token';

  /**
   * Request notification permission & register FCM / Web Notification token
   */
  static async requestPermissionAndRegister(userId?: string, userRole?: string): Promise<string | null> {
    try {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        console.log('[FCMService] Notifications not supported in this environment.');
        return null;
      }

      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }

      if (permission !== 'granted') {
        console.log('[FCMService] Notification permission was denied or dismissed.');
        return null;
      }

      // Generate a stable local device token if Web FCM VAPID key is not set
      let token = localStorage.getItem(FCMService.tokenKey);
      if (!token) {
        token = `web_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem(FCMService.tokenKey, token);
      }

      if (userId) {
        const tokenRef = doc(db, 'fcm_tokens', token);
        await setDoc(tokenRef, {
          token,
          userId,
          userRole: userRole || 'member',
          platform: typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform() ? 'android' : 'web',
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }

      return token;
    } catch (err) {
      console.warn('[FCMService] Error registering push notification token:', err);
      return null;
    }
  }

  /**
   * Send notification to authorized Admin devices when a member submits a prayer
   */
  static async sendAdminPrayerNotification(params: {
    memberName: string;
    hasVoice: boolean;
    hasText: boolean;
    requestId: string;
  }): Promise<void> {
    const { memberName, hasVoice, hasText, requestId } = params;

    let title = '🙏 New Prayer Request';
    let message = `${memberName} submitted a new prayer request.`;

    if (hasVoice && hasText) {
      title = '🙏 New Prayer Request';
      message = `${memberName} submitted a prayer request with a voice recording.`;
    } else if (hasVoice && !hasText) {
      title = '🎙️ New Voice Prayer';
      message = `${memberName} submitted a new voice prayer.`;
    }

    const notifId = `notif_admin_prayer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const notification: AppNotification = {
      id: notifId,
      title,
      message,
      timestamp: new Date().toISOString(),
      type: 'prayer',
      isRead: false,
      linkTab: 'admin',
      targetRole: 'admin',
    };

    try {
      await FirebaseStorageService.addNotification(notification);

      // Trigger local browser alert sound & native push simulation
      FCMService.playNotificationAlertSound();
      FCMService.showLocalSystemNotification(title, message, 'admin', requestId);
    } catch (err) {
      console.error('[FCMService] Error sending admin prayer notification:', err);
    }
  }

  /**
   * Send notification to Member when Pastor / Admin sends a reply (Text or Voice)
   */
  static async sendMemberReplyNotification(params: {
    memberUserId: string;
    memberName?: string;
    requestId: string;
    isVoiceReply?: boolean;
  }): Promise<void> {
    const { memberUserId, requestId, isVoiceReply } = params;

    const title = '🙏 Prayer Reply Received';
    const message = isVoiceReply
      ? 'Pastor sent a voice reply to your prayer request.'
      : 'Pastor replied to your prayer request.';

    const notifId = `notif_member_reply_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const notification: AppNotification = {
      id: notifId,
      title,
      message,
      timestamp: new Date().toISOString(),
      type: 'prayer',
      isRead: false,
      linkTab: 'prayers',
      targetRole: memberUserId,
    };

    try {
      await FirebaseStorageService.addNotification(notification);

      FCMService.playNotificationAlertSound();
      FCMService.showLocalSystemNotification(title, message, 'prayers', requestId);
    } catch (err) {
      console.error('[FCMService] Error sending member reply notification:', err);
    }
  }

  /**
   * Send notification to Member when Pastor / Admin sends a voice reply
   */
  static async sendMemberVoiceReplyNotification(params: {
    memberUserId: string;
    memberName: string;
    requestId: string;
  }): Promise<void> {
    return FCMService.sendMemberReplyNotification({
      memberUserId: params.memberUserId,
      memberName: params.memberName,
      requestId: params.requestId,
      isVoiceReply: true,
    });
  }

  /**
   * Show local system notification if granted
   */
  private static showLocalSystemNotification(title: string, body: string, linkTab: string, requestId?: string) {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const notif = new Notification(title, {
          body,
          icon: '/logo.png',
          badge: '/logo.png',
          tag: requestId || 'tmp_church_notif',
        });
        notif.onclick = () => {
          window.focus();
          if ((window as any).navigateToTab) {
            (window as any).navigateToTab(linkTab);
          }
        };
      } catch (e) {
        console.warn('[FCMService] Could not trigger system notification window:', e);
      }
    }
  }

  /**
   * Audio alert sound (gentle 5-second or short chime)
   */
  private static playNotificationAlertSound() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // A5

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (e) {
      // AudioContext muted or blocked until user gesture
    }
  }

  /**
   * Cleanup token on logout
   */
  static async unregisterToken(): Promise<void> {
    try {
      const token = localStorage.getItem(FCMService.tokenKey);
      if (token) {
        await deleteDoc(doc(db, 'fcm_tokens', token));
        localStorage.removeItem(FCMService.tokenKey);
      }
    } catch (err) {
      console.warn('[FCMService] Error unregistering token:', err);
    }
  }
}
