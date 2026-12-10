import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, auth, googleProvider, signInWithPopup, getRedirectResult, signInWithCredential, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, storage, ref, uploadBytes, uploadBytesResumable, getDownloadURL, deleteObject } from './firebase';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Capacitor } from '@capacitor/core';
import { GoogleAuthProvider } from 'firebase/auth';
import { User as FirebaseUser } from 'firebase/auth';
import { getJitsiMeetingUrl, PERMANENT_ROOM_NAME } from './freeJitsiService';
import { FCMService } from './fcmService';
import {
  User,
  UserRole,
  Sermon,
  Meeting,
  PrayerRequest,
  ChurchEvent,
  AppNotification,
  Announcement,
  LiveStream,
  MeetingAttendance,
  MeetingConfig,
  LiveChatMessage,
  Appointment,
  AppointmentStatus,
} from '../types';
import { INITIAL_MEETINGS, INITIAL_PRAYERS } from '../data/initialData';

// Collection references
const USERS_COL = 'users';
const PRAYERS_COL = 'prayer_requests';
const EVENTS_COL = 'events';
const SERMONS_COL = 'sermons';
const MEETINGS_COL = 'meetings';
const NOTIFICATIONS_COL = 'notifications';
const ANNOUNCEMENTS_COL = 'announcements';
const LIVE_STREAMS_COL = 'live_streams';
const SETTINGS_COL = 'settings';
const ATTENDANCE_COL = 'meeting_attendance';
const LIVE_CHAT_COL = 'live_chat';
const APPOINTMENTS_COL = 'appointments';

// Default initial Admin user in case users collection is empty
const DEFAULT_ADMIN_USER: User = {
  id: 'usr_admin',
  name: 'Pastor Naresh Koluguri',
  email: 'pastor@tejomahimapratyakshatha.org',
  role: 'admin',
  avatar: '/pastor.jpg',
  phone: '+91 98765 43210',
  department: 'Pastoral Care',
  joinedDate: new Date().toISOString().split('T')[0],
};

function sanitizeFirestoreData<T extends object>(data: T): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        clean[key] = sanitizeFirestoreData(value);
      } else {
        clean[key] = value;
      }
    }
  }
  return clean;
}

// Helper function to convert Blob to base64 Data URL as fallback
type FirebaseUserLike = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
};

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export class FirebaseStorageService {
  // ================= GOOGLE AUTHENTICATION =================
  static async signInWithGoogle(): Promise<User> {
    console.log('[FirebaseStorageService] signInWithGoogle initiated. Auth instance exists:', !!auth);

    try {
      const isNative = Capacitor.isNativePlatform();

      if (isNative) {
        console.log('[FirebaseStorageService] Native platform detected. Using Capacitor Firebase Google Sign-In.');

        // IMPORTANT:
        // skipNativeAuth=true means the Capacitor plugin performs the Google
        // OAuth flow and returns the Google credential to the Firebase JS SDK.
        // Do NOT call FirebaseAuthentication.getIdToken() here: that token is
        // a Firebase ID token, not the Google OAuth token expected by
        // GoogleAuthProvider.credential().
        const signInPromise = FirebaseAuthentication.signInWithGoogle({
          skipNativeAuth: true,
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error(
              'Google Sign-In timed out. Verify Google Sign-In is enabled in Firebase, the Android package is org.tejomahima.church, the correct SHA-1/SHA-256 fingerprints are registered, and the APK was rebuilt after npx cap sync android.'
            ));
          }, 30000);
        });

        const result = await Promise.race([signInPromise, timeoutPromise]);

        console.log('[FirebaseStorageService] Native Google Sign-In completed.');

        const idToken = result?.credential?.idToken || null;
        const accessToken = result?.credential?.accessToken || null;

        if (!idToken && !accessToken) {
          throw new Error(
            'Google Sign-In returned no Google ID token or access token. Verify Firebase Android SHA fingerprints and Google Sign-In configuration.'
          );
        }

        // Convert the Google OAuth credential into a Firebase JS Auth
        // credential, then sign the Firebase JS SDK in. This makes
        // auth.currentUser available for Firestore/Storage and the rest
        // of the existing app.
        const credential = GoogleAuthProvider.credential(
          idToken,
          accessToken
        );

        const jsResult = await signInWithCredential(auth, credential);

        if (!jsResult?.user) {
          throw new Error(
            'Google Sign-In completed, but Firebase JS Auth could not create the user session.'
          );
        }

        console.log(
          '[FirebaseStorageService] Firebase JS Auth session created:',
          jsResult.user.email
        );

        return await FirebaseStorageService.syncFirebaseUserToFirestore(jsResult.user);
      }

      console.log('[FirebaseStorageService] Web platform detected. Using signInWithPopup.');

      const result = await signInWithPopup(auth, googleProvider);

      if (!result.user) {
        throw new Error('Google Sign-In completed but no user record was returned.');
      }

      return await FirebaseStorageService.syncFirebaseUserToFirestore(result.user);
    } catch (error: any) {
      console.error('[FirebaseStorageService] Google Auth Error Details:', {
        code: error?.code,
        message: error?.message,
        name: error?.name,
        stack: error?.stack,
      });

      if (error?.code === 'canceled' || error?.code === 'cancelled') {
        const errObj = new Error('Google Sign-In was cancelled.');
        (errObj as any).code = error?.code;
        throw errObj;
      }

      if (error?.message?.includes('No credential') || error?.message?.includes('credential')) {
        throw new Error(
          `Google Sign-In failed: ${error?.message || 'No Google credential was returned.'}`
        );
      }

      if (
        error?.code === 'auth/popup-closed-by-user' ||
        error?.code === 'auth/cancelled-popup-request' ||
        error?.message?.includes('popup-closed-by-user')
      ) {
        const errObj = new Error(
          'Sign-In popup was closed before completing. Please try again.'
        );
        (errObj as any).code = error?.code || 'auth/popup-closed-by-user';
        throw errObj;
      }

      if (
        error?.code === 'auth/api-key-not-valid' ||
        error?.code === 'auth/invalid-api-key' ||
        error?.message?.includes('api-key-not-valid') ||
        error?.message?.includes('api-key') ||
        error?.message?.includes('API key') ||
        error?.message?.includes('api_key')
      ) {
        throw new Error(
          'Firebase API key is not configured or invalid. Please select a Quick Sign-In option below (Pastor / Admin / Member) to enter the app directly.'
        );
      } else if (
        error?.code === 'auth/popup-blocked' ||
        error?.message?.includes('popup')
      ) {
        throw new Error(
          'Pop-up window was blocked or closed by your browser/app. Please use Quick Sign-In (Admin/Pastor/Member) below.'
        );
      } else if (error?.code === 'auth/unauthorized-domain') {
        throw new Error(
          'This app domain is not authorized for Google Sign-In in Firebase console. Please use Quick Sign-In below.'
        );
      } else if (
        error?.code === 'auth/web-storage-unsupported' ||
        error?.message?.includes('initial state') ||
        error?.message?.includes('sessionStorage')
      ) {
        throw new Error(
          'Browser storage isolation detected. Please use Quick Sign-In (Admin/Pastor/Member) below to enter directly.'
        );
      }

      throw error;
    }
  }

  static async handleRedirectResult(): Promise<User | null> {
    console.log('[FirebaseStorageService] handleRedirectResult calling getRedirectResult. Auth state:', !!auth);
    try {
      const result = await getRedirectResult(auth);
      if (result?.user) {
        console.log('[FirebaseStorageService] Redirect result found user:', result.user.email);
        return await FirebaseStorageService.syncFirebaseUserToFirestore(result.user);
      }
      console.log('[FirebaseStorageService] No user in redirect result.');
      return null;
    } catch (err: any) {
      console.error('[FirebaseStorageService] Error getting redirect result details:', {
        code: err.code,
        message: err.message,
        name: err.name,
        stack: err.stack,
        authIsNull: !auth
      });
      return null;
    }
  }

  static async quickSignInAs(role: 'admin' | 'pastor' | 'member'): Promise<User> {
    const usersMap: Record<'admin' | 'pastor' | 'member', User> = {
      admin: {
        id: 'usr_pastor_prashanth',
        name: 'Pastor Hanumakonda Prashanth',
        email: 'hanumakondaprashanth@gmail.com',
        role: 'admin',
        avatar: '/pastor.jpg',
        phone: '+91 98765 43210',
        department: 'Pastoral Care',
        joinedDate: '2023-01-01',
      },
      pastor: {
        id: 'usr_pastor_naresh',
        name: 'Pastor Naresh Koluguri',
        email: 'pastor@tejomahimapratyakshatha.org',
        role: 'pastor',
        avatar: '/pastor.jpg',
        phone: '+91 98765 43211',
        department: 'Pastoral Care',
        joinedDate: '2023-01-01',
      },
      member: {
        id: 'usr_member_john',
        name: 'Brother John',
        email: 'john.member@tejomahima.org',
        role: 'member',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
        phone: '+91 98765 43212',
        department: 'Youth & Children',
        joinedDate: '2023-06-15',
      },
    };
    const selectedUser = usersMap[role];
    try {
      const userRef = doc(db, USERS_COL, selectedUser.id);
      await setDoc(userRef, sanitizeFirestoreData(selectedUser), { merge: true });
    } catch (err) {
      console.warn("Firestore sync skipped during quick sign-in:", err);
    }
    return selectedUser;
  }

  static async signInWithEmail(email: string, pass: string): Promise<User> {
    try {
      const creds = await signInWithEmailAndPassword(auth, email, pass);
      return await FirebaseStorageService.syncFirebaseUserToFirestore(creds.user);
    } catch (error: any) {
      if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        throw new Error('Invalid email or password. Please check your credentials or create a new account.');
      }
      throw error;
    }
  }

  static async signUpWithEmail(email: string, pass: string, displayName?: string): Promise<User> {
    try {
      const creds = await createUserWithEmailAndPassword(auth, email, pass);
      const user = await FirebaseStorageService.syncFirebaseUserToFirestore(creds.user);
      if (displayName && displayName.trim()) {
        const userRef = doc(db, USERS_COL, creds.user.uid);
        await updateDoc(userRef, { name: displayName.trim() });
        user.name = displayName.trim();
      }
      return user;
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('An account with this email already exists. Please try signing in instead.');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Password should be at least 6 characters.');
      }
      throw error;
    }
  }

  static async syncFirebaseUserToFirestore(fbUser: FirebaseUser): Promise<User> {
    const userRef = doc(db, USERS_COL, fbUser.uid);
    const emailLower = (fbUser.email || '').toLowerCase();
    const nowIso = new Date().toISOString();
    const todayDate = nowIso.split('T')[0];

    // Determine default role for new user or specific admin accounts
    let assignedRole: UserRole = 'member';
    if (
      emailLower === 'nareshkoluguri87@gmail.com' ||
      emailLower === 'hanumakondaprashanth@gmail.com' ||
      emailLower === 'admin@tejomahima.org' ||
      emailLower === 'admin.tejomahimaprathyakshatha@gmail.com'
    ) {
      assignedRole = 'admin';
    } else if (emailLower === 'pastor@tejomahimapratyakshatha.org') {
      assignedRole = 'pastor';
    }

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const existingData = snap.data() as Partial<User>;
        
        // Preserve existing assigned role unless user is an explicit admin email
        const finalRole: UserRole =
          (emailLower === 'nareshkoluguri87@gmail.com' || emailLower === 'hanumakondaprashanth@gmail.com' || emailLower === 'admin@tejomahima.org' || emailLower === 'admin.tejomahimaprathyakshatha@gmail.com')
            ? 'admin'
            : (existingData.role || assignedRole);

        const updatedUser: User = {
          id: fbUser.uid,
          uid: fbUser.uid,
          name: fbUser.displayName || existingData.name || fbUser.email?.split('@')[0] || 'Church Member',
          email: fbUser.email || existingData.email || '',
          photoURL: fbUser.photoURL || existingData.photoURL || existingData.avatar || '',
          avatar: fbUser.photoURL || existingData.avatar || existingData.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300',
          role: finalRole,
          department: existingData.department || 'General',
          joinedDate: existingData.joinedDate || todayDate,
          createdAt: existingData.createdAt || nowIso,
          lastLogin: nowIso,
        };

        await setDoc(userRef, updatedUser, { merge: true });
        return updatedUser;
      } else {
        // First-time Google user: automatically create document in Firestore users collection
        const newUser: User = {
          id: fbUser.uid,
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Church Member',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || '',
          avatar: fbUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300',
          role: assignedRole,
          department: 'General',
          joinedDate: todayDate,
          createdAt: nowIso,
          lastLogin: nowIso,
        };

        await setDoc(userRef, newUser);
        return newUser;
      }
    } catch (err) {
      console.error('Error fetching or saving user document in Firestore:', err);
      // Fallback user object to ensure seamless session login
      return {
        id: fbUser.uid,
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Church Member',
        email: fbUser.email || '',
        photoURL: fbUser.photoURL || '',
        avatar: fbUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300',
        role: assignedRole,
        department: 'General',
        joinedDate: todayDate,
        createdAt: nowIso,
        lastLogin: nowIso,
      };
    }
  }

  static async signOutUser(): Promise<void> {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Error signing out:', err);
    }
  }

  // ================= USERS =================
  static async getUsers(): Promise<User[]> {
    try {
      const snap = await getDocs(collection(db, USERS_COL));
      const users = snap.docs.map((doc) => doc.data() as User);
      if (users.length === 0) {
        await setDoc(doc(db, USERS_COL, DEFAULT_ADMIN_USER.id), DEFAULT_ADMIN_USER);
        return [DEFAULT_ADMIN_USER];
      }
      return users;
    } catch (err) {
      console.error('Error fetching users from Firebase:', err);
      return [DEFAULT_ADMIN_USER];
    }
  }

  static subscribeUsers(callback: (users: User[]) => void) {
    return onSnapshot(
      collection(db, USERS_COL),
      async (snap) => {
        const users = snap.docs.map((d) => d.data() as User);
        if (users.length === 0) {
          try {
            await setDoc(doc(db, USERS_COL, DEFAULT_ADMIN_USER.id), DEFAULT_ADMIN_USER);
          } catch (e) {
            console.error('Error initializing default admin user:', e);
          }
        } else {
          callback(users);
        }
      },
      (err) => console.warn('Users Firestore listener connection warning:', err)
    );
  }

  static async addUser(user: User): Promise<void> {
    const userRef = doc(db, USERS_COL, user.id);
    await setDoc(userRef, sanitizeFirestoreData(user));
  }

  static async updateUser(user: User): Promise<void> {
    const userRef = doc(db, USERS_COL, user.id);
    await setDoc(userRef, sanitizeFirestoreData(user), { merge: true });
  }

  static async updateUserRole(userId: string, role: 'admin' | 'pastor' | 'member'): Promise<void> {
    const userRef = doc(db, USERS_COL, userId);
    await updateDoc(userRef, { role });
  }

  static async updateUserDepartment(userId: string, department: User['department']): Promise<void> {
    const userRef = doc(db, USERS_COL, userId);
    await updateDoc(userRef, { department });
  }

  static async deleteUser(id: string): Promise<void> {
    await deleteDoc(doc(db, USERS_COL, id));
  }

  // ================= PRAYER REQUESTS =================
  static async getPrayerRequests(currentUser?: User | null): Promise<PrayerRequest[]> {
    try {
      console.log(`[FirebaseStorageService] Fetching prayer requests from Firestore collection '${PRAYERS_COL}'...`);
      const isAdminPr = currentUser?.role === 'admin';
      const prayCol = collection(db, PRAYERS_COL);
      const prayQ = isAdminPr ? prayCol : currentUser?.uid ? query(prayCol, where('memberUid', '==', currentUser.uid)) : query(prayCol, where('memberUid', '==', '__NO_USER__'));
      const snap = await getDocs(prayQ);
      const prayers = snap.docs.map((doc) => ({ ...doc.data(), id: doc.id } as PrayerRequest));
      console.log(`[FirebaseStorageService] Successfully fetched ${prayers.length} prayer requests from collection '${PRAYERS_COL}'.`);
      return prayers;
    } catch (err) {
      console.error(`[FirebaseStorageService] Error fetching prayer requests from collection '${PRAYERS_COL}':`, err);
      return [];
    }
  }

  static subscribePrayerRequests(callback: (prayers: PrayerRequest[]) => void, currentUser?: User | null) {
    console.log(`[FirebaseStorageService] Subscribing to real-time prayer requests from collection '${PRAYERS_COL}'...`);
    const isAdminPr2 = currentUser?.role === 'admin';
    const prayCol2 = collection(db, PRAYERS_COL);
    const prayQ2 = isAdminPr2 ? prayCol2 : currentUser?.uid ? query(prayCol2, where('memberUid', '==', currentUser.uid)) : query(prayCol2, where('memberUid', '==', '__NO_USER__'));
    return onSnapshot(
      prayQ2,
      (snap) => {
        const prayers = snap.docs.map((d) => ({ ...d.data(), id: d.id } as PrayerRequest));
        console.log(`[FirebaseStorageService] Real-time prayer requests snapshot received: ${prayers.length} documents from '${PRAYERS_COL}'.`);
        callback(prayers);
      },
      (err) => console.warn(`[FirebaseStorageService] Prayer requests listener warning for collection '${PRAYERS_COL}':`, err)
    );
  }

  static async addPrayerRequest(request: PrayerRequest): Promise<void> {
    try {
      console.log("RAW REQUEST", request);
      const sanitized = sanitizeFirestoreData(request);
      console.log(JSON.stringify(sanitized, null, 2));
      console.log(`[FirebaseStorageService] Saving prayer request '${request.id}' to Firestore collection '${PRAYERS_COL}':`, sanitized);
      const ref = doc(db, PRAYERS_COL, request.id);
      console.log("WRITING TO FIRESTORE", sanitized);
      console.log("FINAL OBJECT", JSON.stringify(sanitized, null, 2));
      await setDoc(ref, sanitized);
      console.log(`[FirebaseStorageService] Successfully executed setDoc for '${request.id}' in collection '${PRAYERS_COL}'. Verifying document existence...`);
      
      const verifySnap = await getDoc(ref);
      if (!verifySnap.exists()) {
        throw new Error(`Firestore document verification failed for '${request.id}' in collection '${PRAYERS_COL}'. Document does not exist after write operation.`);
      }
      console.log(`[FirebaseStorageService] Verified prayer request document '${request.id}' exists in Firestore collection '${PRAYERS_COL}'. Saved data:`, verifySnap.data());
    } catch (err: any) {
      console.error(`[FirebaseStorageService] Failed to save prayer request '${request.id}' to collection '${PRAYERS_COL}':`, err);
      throw err;
    }
  }

  static async updatePrayerRequest(request: PrayerRequest): Promise<void> {
    try {
      console.log("RAW REQUEST", request);
      const sanitized = sanitizeFirestoreData(request);
      console.log("SANITIZED REQUEST", sanitized);
      console.log(`[FirebaseStorageService] Updating prayer request '${request.id}' in Firestore collection '${PRAYERS_COL}':`, sanitized);
      const ref = doc(db, PRAYERS_COL, request.id);
      console.log("WRITING TO FIRESTORE", sanitized);
      await setDoc(ref, sanitized, { merge: true });
      console.log(`[FirebaseStorageService] Successfully updated prayer request '${request.id}' in collection '${PRAYERS_COL}'.`);
    } catch (err: any) {
      console.error(`[FirebaseStorageService] Failed to update prayer request '${request.id}' in collection '${PRAYERS_COL}':`, err);
      throw err;
    }
  }

  static async togglePrayForRequest(requestId: string, userId: string): Promise<void> {
    const ref = doc(db, PRAYERS_COL, requestId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as PrayerRequest;
      const prayed = data.prayedUserIds || [];
      const hasPrayed = prayed.includes(userId);
      const newPrayed = hasPrayed ? prayed.filter((id) => id !== userId) : [...prayed, userId];
      const newCount = hasPrayed ? Math.max(0, (data.prayCount || 0) - 1) : (data.prayCount || 0) + 1;
      await updateDoc(ref, {
        prayedUserIds: newPrayed,
        prayCount: newCount,
      });
    }
  }

  static async updatePrayerStatus(
    id: string,
    status: PrayerRequest['status'],
    pastorNote?: string,
    pastorReplyBy?: string
  ): Promise<void> {
    try {
      const ref = doc(db, PRAYERS_COL, id);
      const snap = await getDoc(ref);
      const existingData = snap.exists() ? (snap.data() as PrayerRequest) : null;

      const nowIso = new Date().toISOString();
      const newStatus = (pastorNote !== undefined && pastorNote.trim().length > 0) ? 'Answered' : status;

      const updateData: any = {
        status: newStatus,
        updatedAt: nowIso,
      };

      if (pastorNote !== undefined) {
        updateData.pastorNote = pastorNote;
        updateData.pastorReply = pastorNote;
        updateData.pastorReplyAt = nowIso;
        updateData.pastorReplyBy = pastorReplyBy || auth.currentUser?.displayName || 'Pastor';
      }

      await updateDoc(ref, updateData);

      // Trigger member notification if reply text was saved
      if (pastorNote && pastorNote.trim().length > 0 && existingData) {
        const memberUid = existingData.memberUid || existingData.userId;
        if (memberUid) {
          try {
            await FCMService.sendMemberReplyNotification({
              memberUserId: memberUid,
              memberName: existingData.memberName || existingData.userName,
              requestId: id,
              isVoiceReply: false,
            });
          } catch (notifErr) {
            console.warn('[FirebaseStorageService] Could not send reply notification:', notifErr);
          }
        }
      }
    } catch (err: any) {
      console.error(`[FirebaseStorageService] Failed to update prayer status/reply for request '${id}':`, err);
      throw err;
    }
  }

  static async deletePastorReply(id: string): Promise<void> {
    if (!id) throw new Error("Invalid prayer request ID provided for reply deletion.");
    const ref = doc(db, PRAYERS_COL, id);
    await updateDoc(ref, {
      pastorNote: '',
      pastorReply: '',
      pastorReplyAt: '',
      pastorReplyBy: '',
      status: 'Pending',
      updatedAt: new Date().toISOString(),
    });
  }

  static async deletePrayerRequest(id: string): Promise<void> {
    if (!id) {
      throw new Error("Invalid prayer request ID provided for deletion.");
    }
    console.log(`[FirebaseStorageService] Initiating deletion for prayer request document ID '${id}'...`);
    try {
      const docRef = doc(db, PRAYERS_COL, id);
      
      // Read audio storage paths before deleting doc if available
      let audioPathsToDelete: string[] = [];
      try {
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data() as PrayerRequest;
          if (data.voiceStoragePath) audioPathsToDelete.push(data.voiceStoragePath);
          if (data.audioStoragePath) audioPathsToDelete.push(data.audioStoragePath);
          if (data.pastorVoiceReplyStoragePath) audioPathsToDelete.push(data.pastorVoiceReplyStoragePath);
          if (data.adminVoiceReply?.storagePath) audioPathsToDelete.push(data.adminVoiceReply.storagePath);
        }
      } catch (readErr) {
        console.warn(`[FirebaseStorageService] Optional doc read before delete failed:`, readErr);
      }

      // Delete the Firestore document IMMEDIATELY so real-time onSnapshot triggers in <1s across all clients
      await deleteDoc(docRef);
      console.log(`[FirebaseStorageService] Successfully deleted prayer request document '${id}' from Firestore.`);

      // Asynchronously clean up audio files from Firebase Storage in background without blocking or delaying UI
      setTimeout(() => {
        const storageDeletes: Promise<any>[] = [];
        ['webm', 'm4a', 'ogg', 'wav'].forEach((ext) => {
          storageDeletes.push(deleteObject(ref(storage, `prayer_recordings/${id}_voice.${ext}`)).catch(() => null));
          storageDeletes.push(deleteObject(ref(storage, `prayer_replies/${id}_admin_reply.${ext}`)).catch(() => null));
        });
        audioPathsToDelete.forEach((path) => {
          if (path) storageDeletes.push(deleteObject(ref(storage, path)).catch(() => null));
        });
        Promise.allSettled(storageDeletes).catch(() => null);
      }, 0);

    } catch (err: any) {
      console.error(`[FirebaseStorageService] Error deleting prayer request '${id}':`, err);
      throw err;
    }
  }

  static async uploadVoiceRecording(
    audioBlob: Blob,
    requestId: string,
    onProgress?: (progress: number) => void
  ): Promise<string> {
    try {
      const cleanType = audioBlob.type ? audioBlob.type.split(';')[0] : 'audio/webm';
      let ext = 'webm';
      if (cleanType.includes('wav')) ext = 'wav';
      else if (cleanType.includes('mp4') || cleanType.includes('m4a')) ext = 'm4a';
      else if (cleanType.includes('ogg')) ext = 'ogg';

      const storageRef = ref(storage, `prayer_recordings/${requestId}_voice.${ext}`);
      
      if (onProgress) onProgress(10);

      const uploadTask = uploadBytesResumable(storageRef, audioBlob, {
        contentType: cleanType || 'audio/webm',
      });

      return new Promise<string>((resolve, reject) => {
        let isSettled = false;

        const timeoutId = setTimeout(() => {
          if (!isSettled) {
            isSettled = true;
            try { uploadTask.cancel(); } catch (e) {}
            console.warn('[FirebaseStorageService] Storage upload timed out, converting blob to data URL...');
            blobToDataURL(audioBlob).then((url) => {
              if (onProgress) onProgress(100);
              resolve(url);
            }).catch(reject);
          }
        }, 20000);

        uploadTask.on(
          'state_changed',
          (snapshot) => {
            if (isSettled) return;
            if (snapshot.totalBytes > 0 && onProgress) {
              const rawPct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              const pct = Math.min(95, Math.max(10, rawPct));
              onProgress(pct);
            }
          },
          async (error) => {
            if (isSettled) return;
            isSettled = true;
            clearTimeout(timeoutId);
            console.warn('[FirebaseStorageService] Audio upload error, falling back to Data URL:', error);
            try {
              const dataUrl = await blobToDataURL(audioBlob);
              if (onProgress) onProgress(100);
              resolve(dataUrl);
            } catch (fallbackErr) {
              reject(error);
            }
          },
          async () => {
            if (isSettled) return;
            isSettled = true;
            clearTimeout(timeoutId);
            try {
              if (onProgress) onProgress(98);
              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              if (onProgress) onProgress(100);
              console.log('[FirebaseStorageService] Audio uploaded successfully URL:', downloadUrl);
              resolve(downloadUrl);
            } catch (err) {
              console.warn('[FirebaseStorageService] getDownloadURL error, falling back to Data URL:', err);
              try {
                const dataUrl = await blobToDataURL(audioBlob);
                if (onProgress) onProgress(100);
                resolve(dataUrl);
              } catch (fallbackErr) {
                reject(err);
              }
            }
          }
        );
      });
    } catch (err) {
      console.error('[FirebaseStorageService] Failed to initiate audio upload:', err);
      return blobToDataURL(audioBlob);
    }
  }

  static async uploadAdminVoiceReply(
    audioBlob: Blob,
    requestId: string,
    onProgress?: (progress: number) => void
  ): Promise<string> {
    try {
      const cleanType = audioBlob.type ? audioBlob.type.split(';')[0] : 'audio/webm';
      let ext = 'webm';
      if (cleanType.includes('wav')) ext = 'wav';
      else if (cleanType.includes('mp4') || cleanType.includes('m4a')) ext = 'm4a';
      else if (cleanType.includes('ogg')) ext = 'ogg';

      const storageRef = ref(storage, `prayer_replies/${requestId}_admin_reply.${ext}`);
      
      if (onProgress) onProgress(10);

      const uploadTask = uploadBytesResumable(storageRef, audioBlob, {
        contentType: cleanType || 'audio/webm',
      });

      return new Promise<string>((resolve, reject) => {
        let isSettled = false;

        const timeoutId = setTimeout(() => {
          if (!isSettled) {
            isSettled = true;
            try { uploadTask.cancel(); } catch (e) {}
            console.warn('[FirebaseStorageService] Admin reply upload timed out, converting blob to data URL...');
            blobToDataURL(audioBlob).then((url) => {
              if (onProgress) onProgress(100);
              resolve(url);
            }).catch(reject);
          }
        }, 20000);

        uploadTask.on(
          'state_changed',
          (snapshot) => {
            if (isSettled) return;
            if (snapshot.totalBytes > 0 && onProgress) {
              const rawPct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              const pct = Math.min(95, Math.max(10, rawPct));
              onProgress(pct);
            }
          },
          async (error) => {
            if (isSettled) return;
            isSettled = true;
            clearTimeout(timeoutId);
            console.warn('[FirebaseStorageService] Admin audio upload error, falling back to Data URL:', error);
            try {
              const dataUrl = await blobToDataURL(audioBlob);
              if (onProgress) onProgress(100);
              resolve(dataUrl);
            } catch (fallbackErr) {
              reject(error);
            }
          },
          async () => {
            if (isSettled) return;
            isSettled = true;
            clearTimeout(timeoutId);
            try {
              if (onProgress) onProgress(98);
              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              if (onProgress) onProgress(100);
              console.log('[FirebaseStorageService] Admin audio uploaded successfully URL:', downloadUrl);
              resolve(downloadUrl);
            } catch (err) {
              console.warn('[FirebaseStorageService] getDownloadURL error, falling back to Data URL:', err);
              try {
                const dataUrl = await blobToDataURL(audioBlob);
                if (onProgress) onProgress(100);
                resolve(dataUrl);
              } catch (fallbackErr) {
                reject(err);
              }
            }
          }
        );
      });
    } catch (err) {
      console.error('[FirebaseStorageService] Failed to initiate admin audio upload:', err);
      return blobToDataURL(audioBlob);
    }
  }

  static async saveAdminVoiceReply(
    requestId: string,
    reply: import('../types').AdminVoiceReply
  ): Promise<void> {
    try {
      const prayerRef = doc(db, PRAYERS_COL, requestId);
      const snap = await getDoc(prayerRef);
      const existingData = snap.exists() ? (snap.data() as PrayerRequest) : null;

      const nowIso = reply.createdAt || new Date().toISOString();
      const pastorReplyBy = reply.adminName || 'Pastor';

      const updateData = {
        adminVoiceReply: sanitizeFirestoreData(reply),
        pastorVoiceReplyUrl: reply.voiceUrl,
        pastorVoiceReplyStoragePath: reply.storagePath || '',
        pastorVoiceReplyAt: nowIso,
        pastorVoiceReplyBy: pastorReplyBy,
        pastorVoiceReplyDuration: reply.duration || 'Voice Reply',
        status: 'Answered' as const,
        updatedAt: nowIso,
      };

      await updateDoc(prayerRef, updateData);

      // Trigger member notification for voice reply
      if (existingData) {
        const memberUid = existingData.memberUid || existingData.userId;
        if (memberUid) {
          try {
            await FCMService.sendMemberReplyNotification({
              memberUserId: memberUid,
              memberName: existingData.memberName || existingData.userName,
              requestId,
              isVoiceReply: true,
            });
          } catch (notifErr) {
            console.warn('[FirebaseStorageService] Could not send voice reply notification:', notifErr);
          }
        }
      }
    } catch (err: any) {
      console.error(`[FirebaseStorageService] Failed to save admin voice reply for request '${requestId}':`, err);
      throw err;
    }
  }

  static async deleteVoiceRecording(
    requestId: string,
    target: 'member' | 'admin_reply' | 'both'
  ): Promise<void> {
    const prayerRef = doc(db, PRAYERS_COL, requestId);
    const updates: Record<string, any> = {};
    const storageDeletes: Promise<any>[] = [];

    if (target === 'member' || target === 'both') {
      ['webm', 'm4a', 'ogg', 'wav'].forEach((ext) => {
        const storageRef = ref(storage, `prayer_recordings/${requestId}_voice.${ext}`);
        storageDeletes.push(deleteObject(storageRef).catch(() => null));
      });
      updates.voiceUrl = deleteField();
      updates.voiceDuration = deleteField();
      updates.voiceDurationSeconds = deleteField();
      updates.voiceStoragePath = deleteField();
    }

    if (target === 'admin_reply' || target === 'both') {
      ['webm', 'm4a', 'ogg', 'wav'].forEach((ext) => {
        const storageRef = ref(storage, `prayer_replies/${requestId}_admin_reply.${ext}`);
        storageDeletes.push(deleteObject(storageRef).catch(() => null));
      });
      updates.adminVoiceReply = deleteField();
    }

    if (Object.keys(updates).length > 0) {
      await Promise.all([
        Promise.allSettled(storageDeletes),
        updateDoc(prayerRef, updates).catch((err) => {
          console.error('[FirebaseStorageService] Firestore updateDoc error during deleteVoiceRecording:', err);
          throw err;
        }),
      ]);
    }
  }

  // ================= RETENTION SETTINGS =================
  static async getVoiceRetentionSettings(): Promise<import('../types').VoiceRetentionSettings> {
    try {
      const configRef = doc(db, SETTINGS_COL, 'retention');
      const snap = await getDoc(configRef);
      if (snap.exists()) {
        return snap.data() as import('../types').VoiceRetentionSettings;
      }
      const defaultSettings = { retentionDays: 7, updatedAt: new Date().toISOString() };
      await setDoc(configRef, defaultSettings);
      return defaultSettings;
    } catch (err) {
      console.warn('Error fetching retention settings:', err);
      return { retentionDays: 7, updatedAt: new Date().toISOString() };
    }
  }

  static subscribeVoiceRetentionSettings(callback: (s: import('../types').VoiceRetentionSettings) => void) {
    const configRef = doc(db, SETTINGS_COL, 'retention');
    return onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          callback(snap.data() as import('../types').VoiceRetentionSettings);
        } else {
          const defaultSettings = { retentionDays: 7, updatedAt: new Date().toISOString() };
          setDoc(configRef, defaultSettings).catch(() => null);
          callback(defaultSettings);
        }
      },
      (err) => {
        console.warn('Retention settings listener error:', err);
        callback({ retentionDays: 7, updatedAt: new Date().toISOString() });
      }
    );
  }

  static async updateVoiceRetentionSettings(settings: import('../types').VoiceRetentionSettings): Promise<void> {
    const configRef = doc(db, SETTINGS_COL, 'retention');
    await setDoc(configRef, {
      ...settings,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  }

  static async cleanupExpiredVoiceRecordings(customDays?: number): Promise<{ deletedCount: number }> {
    let deletedCount = 0;
    try {
      const retention = customDays ?? (await FirebaseStorageService.getVoiceRetentionSettings()).retentionDays;
      if (!retention || retention <= 0) return { deletedCount: 0 };

      const cutoffMs = Date.now() - retention * 24 * 60 * 60 * 1000;
      const snap = await getDocs(collection(db, PRAYERS_COL));

      for (const d of snap.docs) {
        const prayer = d.data() as PrayerRequest;
        const createdAtTime = prayer.createdAt ? new Date(prayer.createdAt).getTime() : new Date(prayer.date).getTime();

        if (isNaN(createdAtTime) || createdAtTime >= cutoffMs) continue;

        let needsClean = false;
        if (prayer.voiceUrl || prayer.adminVoiceReply) {
          needsClean = true;
        }

        if (needsClean) {
          await FirebaseStorageService.deleteVoiceRecording(prayer.id, 'both');
          deletedCount++;
        }
      }
    } catch (err) {
      console.error('Error during cleanup of expired voice recordings:', err);
    }
    return { deletedCount };
  }

  // ================= EVENTS =================
  static async getEvents(): Promise<ChurchEvent[]> {
    try {
      const snap = await getDocs(collection(db, EVENTS_COL));
      return snap.docs.map((doc) => doc.data() as ChurchEvent);
    } catch (err) {
      console.error('Error fetching events from Firebase:', err);
      return [];
    }
  }

  static subscribeEvents(callback: (events: ChurchEvent[]) => void) {
    return onSnapshot(
      collection(db, EVENTS_COL),
      (snap) => {
        const events = snap.docs.map((d) => d.data() as ChurchEvent);
        callback(events);
      },
      (err) => console.error('Error in events listener:', err)
    );
  }

  static async addEvent(event: ChurchEvent): Promise<void> {
    const sanitized = sanitizeFirestoreData(event);
    const ref = doc(db, EVENTS_COL, event.id);
    await setDoc(ref, sanitized);
  }

  static async updateEvent(event: ChurchEvent): Promise<void> {
    const sanitized = sanitizeFirestoreData(event);
    const ref = doc(db, EVENTS_COL, event.id);
    await setDoc(ref, sanitized, { merge: true });
  }

  static async toggleEventRSVP(eventId: string, userId: string): Promise<void> {
    const ref = doc(db, EVENTS_COL, eventId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as ChurchEvent;
      const registered = data.registeredUserIds || [];
      const isReg = registered.includes(userId);
      const registeredUserIds = isReg ? registered.filter((id) => id !== userId) : [...registered, userId];
      await updateDoc(ref, { registeredUserIds });
    }
  }

  static async deleteEvent(id: string): Promise<void> {
    await deleteDoc(doc(db, EVENTS_COL, id));
  }

  // ================= SERMONS =================
  static async getSermons(): Promise<Sermon[]> {
    try {
      const snap = await getDocs(collection(db, SERMONS_COL));
      return snap.docs.map((doc) => doc.data() as Sermon);
    } catch (err) {
      console.error('Error fetching sermons from Firebase:', err);
      return [];
    }
  }

  static subscribeSermons(callback: (sermons: Sermon[]) => void) {
    return onSnapshot(
      collection(db, SERMONS_COL),
      (snap) => {
        const sermons = snap.docs.map((d) => d.data() as Sermon);
        callback(sermons);
      },
      (err) => console.error('Error in sermons listener:', err)
    );
  }

  static async addSermon(sermon: Sermon): Promise<void> {
    const sanitized = sanitizeFirestoreData(sermon);
    const ref = doc(db, SERMONS_COL, sermon.id);
    await setDoc(ref, sanitized);
  }

  static async updateSermon(sermon: Sermon): Promise<void> {
    const sanitized = sanitizeFirestoreData(sermon);
    const ref = doc(db, SERMONS_COL, sermon.id);
    await setDoc(ref, sanitized, { merge: true });
  }

  // ================= LIVE STREAMS =================
  static subscribeToLiveStream(callback: (stream: LiveStream | null) => void) {
    const liveDocRef = doc(db, LIVE_STREAMS_COL, 'active_stream');
    return onSnapshot(
      liveDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as LiveStream;
          if (data && data.isLive && data.youtubeId) {
            callback(data);
          } else {
            callback(null);
          }
        } else {
          callback(null);
        }
      },
      (err) => {
        console.error('Error in live_streams onSnapshot:', err);
        callback(null);
      }
    );
  }

  static async updateLiveStream(
    youtubeId: string,
    title?: string,
    speaker?: string,
    description?: string
  ): Promise<void> {
    const liveDocRef = doc(db, LIVE_STREAMS_COL, 'active_stream');
    const liveData: LiveStream = {
      id: 'active_stream',
      youtubeId,
      title: title || 'Tejomahima Prathyakshatha Live Stream Broadcast',
      speaker: speaker || 'Pastor Naresh Koluguri',
      isLive: true,
      category: 'Sunday Worship Service',
      description: description || 'Live streaming praise, worship, and divine word.',
      updatedAt: new Date().toISOString(),
      startedAt: new Date().toISOString(),
    };
    await setDoc(liveDocRef, liveData);

    // Also update or add to sermons for archival search
    const snap = await getDocs(collection(db, SERMONS_COL));
    const liveSermon = snap.docs.find((d) => d.data().isLive);
    if (liveSermon) {
      await updateDoc(doc(db, SERMONS_COL, liveSermon.id), { youtubeId, isLive: true });
    } else {
      const liveId = `sermon_live_${Date.now()}`;
      await setDoc(doc(db, SERMONS_COL, liveId), {
        id: liveId,
        title: liveData.title,
        speaker: liveData.speaker,
        date: new Date().toISOString().split('T')[0],
        duration: 'Live Broadcast',
        youtubeId,
        category: 'Sunday Service',
        description: liveData.description,
        notes: ['Join us live in divine faith and worship.'],
        isLive: true,
      });
    }
  }

  static async endLiveStream(): Promise<void> {
    const liveDocRef = doc(db, LIVE_STREAMS_COL, 'active_stream');
    await setDoc(liveDocRef, { isLive: false, updatedAt: new Date().toISOString() }, { merge: true });

    // Mark any live sermons in sermons collection as not live
    const snap = await getDocs(collection(db, SERMONS_COL));
    for (const d of snap.docs) {
      if (d.data().isLive) {
        await updateDoc(doc(db, SERMONS_COL, d.id), { isLive: false });
      }
    }
  }

  static async updateLiveSermonUrl(youtubeId: string): Promise<void> {
    await FirebaseStorageService.updateLiveStream(youtubeId);
  }

  static async deleteSermon(id: string): Promise<void> {
    await deleteDoc(doc(db, SERMONS_COL, id));
  }

  // ================= MEETINGS =================
  static async getMeetings(): Promise<Meeting[]> {
    try {
      const snap = await getDocs(collection(db, MEETINGS_COL));
      return snap.docs.map((doc) => doc.data() as Meeting);
    } catch (err) {
      console.error('Error fetching meetings from Firebase:', err);
      return [];
    }
  }

  static subscribeMeetings(callback: (meetings: Meeting[]) => void) {
    return onSnapshot(
      collection(db, MEETINGS_COL),
      async (snap) => {
        if (snap.empty) {
          for (const m of INITIAL_MEETINGS) {
            await setDoc(doc(db, MEETINGS_COL, m.id), m);
          }
          return;
        }
        // Ensure permanent fellowship meeting exists
        const permMeetingDoc = snap.docs.find(d => d.id === 'permanent_fellowship');
        if (!permMeetingDoc) {
          await setDoc(doc(db, MEETINGS_COL, 'permanent_fellowship'), INITIAL_MEETINGS[0]);
        }
        
        const meetings = snap.docs.map((d) => {
          const data = d.data() as Meeting;
          const defaultUrl = getJitsiMeetingUrl(data.roomName || PERMANENT_ROOM_NAME);
          return {
            ...data,
            roomName: data.roomName || PERMANENT_ROOM_NAME,
            jitsiRoomName: data.jitsiRoomName || PERMANENT_ROOM_NAME,
            meetingUrl: data.meetingUrl && !data.meetingUrl.includes('meet.jit.si') ? data.meetingUrl : defaultUrl,
            jitsiUrl: data.jitsiUrl && !data.jitsiUrl.includes('meet.jit.si') ? data.jitsiUrl : defaultUrl,
          };
        });
        callback(meetings);
      },
      (err) => console.error('Error in meetings listener:', err)
    );
  }

  static async addMeeting(meeting: Meeting): Promise<void> {
    const cleanTitle = (meeting.title || 'Fellowship').trim().replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    const datePart = meeting.scheduledTime ? new Date(meeting.scheduledTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
    const roomName = meeting.roomName || meeting.jitsiRoomName || `TMP-${cleanTitle}-${datePart}`;
    const meetingUrl = getJitsiMeetingUrl(roomName);

    const meetingData = sanitizeFirestoreData({
      ...meeting,
      title: meeting.title,
      description: meeting.description || '',
      roomName,
      jitsiRoomName: roomName,
      meetingUrl,
      jitsiUrl: meetingUrl,
      scheduledTime: meeting.scheduledTime || new Date().toISOString(),
      status: meeting.status || 'upcoming',
    });
    const ref = doc(db, MEETINGS_COL, meeting.id);
    await setDoc(ref, meetingData);
  }

  static async updateMeeting(meeting: Meeting): Promise<void> {
    const cleanTitle = (meeting.title || 'Fellowship').trim().replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    const datePart = meeting.scheduledTime ? new Date(meeting.scheduledTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
    const roomName = meeting.roomName || meeting.jitsiRoomName || `TMP-${cleanTitle}-${datePart}`;
    const meetingUrl = getJitsiMeetingUrl(roomName);

    const meetingData = sanitizeFirestoreData({
      ...meeting,
      title: meeting.title,
      description: meeting.description || '',
      roomName,
      jitsiRoomName: roomName,
      meetingUrl,
      jitsiUrl: meetingUrl,
      scheduledTime: meeting.scheduledTime || new Date().toISOString(),
      status: meeting.status || 'upcoming',
    });
    const ref = doc(db, MEETINGS_COL, meeting.id);
    await setDoc(ref, meetingData, { merge: true });
  }

  static async updateMeetingStatus(meetingId: string, status: 'upcoming' | 'live' | 'ended'): Promise<void> {
    const ref = doc(db, MEETINGS_COL, meetingId);
    await updateDoc(ref, { status });
  }

  static async toggleMeetingReminder(meetingId: string, userId: string): Promise<boolean> {
    const ref = doc(db, MEETINGS_COL, meetingId);
    const snap = await getDoc(ref);
    let isSet = false;
    if (snap.exists()) {
      const data = snap.data() as Meeting;
      const reminders = data.reminderUserIds || [];
      const has = reminders.includes(userId);
      const newReminders = has ? reminders.filter((id) => id !== userId) : [...reminders, userId];
      isSet = !has;
      await updateDoc(ref, { reminderUserIds: newReminders });
    }
    return isSet;
  }

  static async deleteMeeting(id: string): Promise<void> {
    await deleteDoc(doc(db, MEETINGS_COL, id));
  }

  // ================= NOTIFICATIONS =================
  static async getNotifications(currentUser?: User | null): Promise<AppNotification[]> {
    try {
      const isAdminOrPastor = currentUser?.role === 'admin' || currentUser?.role === 'pastor';
      const notifQuery = collection(db, NOTIFICATIONS_COL);

      const snap = await getDocs(notifQuery);
      let notifs = snap.docs.map((doc) => doc.data() as AppNotification);
      if (!isAdminOrPastor) {
        notifs = notifs.filter((n) => {
          if (n.targetRole === 'admin') return false;
          if (currentUser?.id && n.targetRole === currentUser.id) return true;
          if (n.targetRole === 'member' || n.targetRole === 'all' || !n.targetRole) return true;
          return false;
        });
      }
      return notifs;
    } catch (err) {
      console.error('Error fetching notifications from Firebase:', err);
      return [];
    }
  }

  static subscribeNotifications(
    callback: (notifications: AppNotification[]) => void,
    currentUser?: User | null
  ) {
    const isAdminOrPastor = currentUser?.role === 'admin' || currentUser?.role === 'pastor';
    const notifQuery = collection(db, NOTIFICATIONS_COL);

    return onSnapshot(
      notifQuery,
      (snap) => {
        let notifs = snap.docs.map((d) => d.data() as AppNotification);
        if (!isAdminOrPastor) {
          notifs = notifs.filter((n) => {
            if (n.targetRole === 'admin') return false;
            if (currentUser?.id && n.targetRole === currentUser.id) return true;
            if (n.targetRole === 'member' || n.targetRole === 'all' || !n.targetRole) return true;
            return false;
          });
        }
        callback(notifs);
      },
      (err) => console.error('Error in notifications listener:', err)
    );
  }

  static async addNotification(notification: AppNotification): Promise<void> {
    const sanitized = sanitizeFirestoreData(notification);
    const ref = doc(db, NOTIFICATIONS_COL, notification.id);
    await setDoc(ref, sanitized);
  }

  static async updateNotification(notification: AppNotification): Promise<void> {
    const sanitized = sanitizeFirestoreData(notification);
    const ref = doc(db, NOTIFICATIONS_COL, notification.id);
    await setDoc(ref, sanitized, { merge: true });
  }

  static async deleteNotification(id: string): Promise<void> {
    await deleteDoc(doc(db, NOTIFICATIONS_COL, id));
  }

  static async markAllNotificationsRead(): Promise<void> {
    const snap = await getDocs(collection(db, NOTIFICATIONS_COL));
    const promises = snap.docs.map((d) => updateDoc(d.ref, { isRead: true }));
    await Promise.all(promises);
  }

  // ================= ANNOUNCEMENTS =================
  static async getAnnouncements(): Promise<Announcement[]> {
    try {
      const snap = await getDocs(collection(db, ANNOUNCEMENTS_COL));
      return snap.docs.map((doc) => doc.data() as Announcement);
    } catch (err) {
      console.error('Error fetching announcements from Firebase:', err);
      return [];
    }
  }

  static subscribeAnnouncements(callback: (announcements: Announcement[]) => void) {
    return onSnapshot(
      collection(db, ANNOUNCEMENTS_COL),
      (snap) => {
        const items = snap.docs.map((d) => d.data() as Announcement);
        callback(items);
      },
      (err) => console.error('Error in announcements listener:', err)
    );
  }

  static async addAnnouncement(announcement: Announcement): Promise<void> {
    const sanitized = sanitizeFirestoreData(announcement);
    const ref = doc(db, ANNOUNCEMENTS_COL, announcement.id);
    await setDoc(ref, sanitized);
  }

  static async updateAnnouncement(announcement: Announcement): Promise<void> {
    const sanitized = sanitizeFirestoreData(announcement);
    const ref = doc(db, ANNOUNCEMENTS_COL, announcement.id);
    await setDoc(ref, sanitized, { merge: true });
  }

  static async deleteAnnouncement(id: string): Promise<void> {
    await deleteDoc(doc(db, ANNOUNCEMENTS_COL, id));
  }

  // ================= MEETING PIN & ATTENDANCE =================
  static subscribeMeetingPin(callback: (pin: string) => void) {
    const configRef = doc(db, SETTINGS_COL, 'meetingConfig');
    return onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as MeetingConfig;
          callback(data.pin || '7777');
        } else {
          // Initialize default PIN
          setDoc(configRef, { pin: '7777', updatedAt: new Date().toISOString() }, { merge: true });
          callback('7777');
        }
      },
      (err) => {
        console.error('Error subscribing meeting PIN:', err);
        callback('7777');
      }
    );
  }

  static async getMeetingPin(): Promise<string> {
    try {
      const configRef = doc(db, SETTINGS_COL, 'meetingConfig');
      const snap = await getDoc(configRef);
      if (snap.exists()) {
        const data = snap.data() as MeetingConfig;
        return data.pin || '7777';
      }
      await setDoc(configRef, { pin: '7777', updatedAt: new Date().toISOString() });
      return '7777';
    } catch (err) {
      console.error('Error getting meeting PIN:', err);
      return '7777';
    }
  }

  static async updateMeetingPin(pin: string, updatedBy?: string): Promise<void> {
    const configRef = doc(db, SETTINGS_COL, 'meetingConfig');
    await setDoc(
      configRef,
      {
        pin: pin.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: updatedBy || 'Pastor',
      },
      { merge: true }
    );
  }

  static async recordMeetingAttendance(memberName: string, userId?: string, role?: string): Promise<void> {
    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ref = doc(db, ATTENDANCE_COL, id);
    const log: MeetingAttendance = {
      id,
      memberName: memberName.trim() || 'Church Member',
      userId: userId || 'anonymous',
      joinTime: new Date().toISOString(),
      meetingRoom: 'TejomahimaPrathyakshatha',
      role: role || 'member',
    };
    await setDoc(ref, log);
  }

  static subscribeMeetingAttendance(callback: (logs: MeetingAttendance[]) => void) {
    return onSnapshot(
      collection(db, ATTENDANCE_COL),
      (snap) => {
        const logs = snap.docs.map((d) => d.data() as MeetingAttendance);
        // Sort newest first
        logs.sort((a, b) => new Date(b.joinTime).getTime() - new Date(a.joinTime).getTime());
        callback(logs);
      },
      (err) => console.error('Error listening to meeting attendance:', err)
    );
  }

  // ================= LIVE WORSHIP CHAT =================
  static subscribeLiveChat(streamOrVideoId: string, callback: (messages: LiveChatMessage[]) => void) {
    return onSnapshot(
      collection(db, LIVE_CHAT_COL),
      (snap) => {
        const msgs = snap.docs
          .map((d) => d.data() as LiveChatMessage)
          .filter((m) => m.streamOrVideoId === streamOrVideoId);
        // Sort chronologically (oldest first)
        msgs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        callback(msgs);
      },
      (err) => {
        console.error('Error in live chat listener:', err);
        callback([]);
      }
    );
  }

  static async addLiveChatMessage(message: LiveChatMessage): Promise<void> {
    const ref = doc(db, LIVE_CHAT_COL, message.id);
    await setDoc(ref, message);
  }

  static async deleteLiveChatMessage(id: string): Promise<void> {
    await deleteDoc(doc(db, LIVE_CHAT_COL, id));
  }

  // ================= APPOINTMENTS =================

  static async createAppointment(
    appointment: Omit<Appointment, 'id'>
  ): Promise<string> {
    try {
      const appointmentRef = doc(collection(db, APPOINTMENTS_COL));

      const data = sanitizeFirestoreData({
        ...appointment,
        id: appointmentRef.id,
      });

      await setDoc(appointmentRef, data);

      console.log(
        '[FirebaseStorageService] Appointment created:',
        appointmentRef.id
      );

      return appointmentRef.id;
    } catch (error) {
      console.error(
        '[FirebaseStorageService] Error creating appointment:',
        error
      );
      throw error;
    }
  }

  static async getAppointments(): Promise<Appointment[]> {
    try {
      const snapshot = await getDocs(collection(db, APPOINTMENTS_COL));

      return snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Appointment[];
    } catch (error) {
      console.error(
        '[FirebaseStorageService] Error getting appointments:',
        error
      );
      return [];
    }
  }

  static subscribeAppointments(
    callback: (appointments: Appointment[]) => void
  ): () => void {
    const appointmentsRef = collection(db, APPOINTMENTS_COL);

    return onSnapshot(
      appointmentsRef,
      (snapshot) => {
        const appointments = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Appointment[];

        callback(appointments);
      },
      (error) => {
        console.error(
          '[FirebaseStorageService] Appointment subscription error:',
          error
        );
      }
    );
  }

  static async updateAppointmentStatus(
    appointmentId: string,
    status: AppointmentStatus,
    adminNote?: string
  ): Promise<void> {
    const appointmentRef = doc(
      db,
      APPOINTMENTS_COL,
      appointmentId
    );

    await updateDoc(
      appointmentRef,
      sanitizeFirestoreData({
        status,
        adminNote,
        updatedAt: new Date().toISOString(),
      })
    );
  }

  static async rescheduleAppointment(
    appointmentId: string,
    rescheduledDate: string,
    rescheduledTime: string,
    adminNote?: string
  ): Promise<void> {
    const appointmentRef = doc(
      db,
      APPOINTMENTS_COL,
      appointmentId
    );

    await updateDoc(
      appointmentRef,
      sanitizeFirestoreData({
        status: 'Rescheduled',
        rescheduledDate,
        rescheduledTime,
        adminNote,
        updatedAt: new Date().toISOString(),
      })
    );
  }
}


