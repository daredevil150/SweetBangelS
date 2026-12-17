import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  User,
  Profile,
  ChatRequest,
  Chat,
  Message,
  Report,
  Block,
  ActiveScreen,
  Gender,
  LivenessSubmission,
  PhotoModerationRecord,
  AuditLogEntry,
  ClientProfileView,
  VerificationStatus,
  AccountStatus,
  ActiveCallState,
  CallType,
  CallStatus,
  IncomingCallNotificationData,
  EmergencyContact,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_PROFILES,
  INITIAL_CHAT_REQUESTS,
  INITIAL_CHATS,
  INITIAL_MESSAGES,
  INITIAL_REPORTS,
  INITIAL_BLOCKS,
  INITIAL_LIVENESS_SUBMISSIONS,
  INITIAL_PHOTO_MODERATIONS,
  INITIAL_AUDIT_LOG,
} from '../data/initialData';
import {
  haversineDistance,
  formatRoundedDistance,
  getMinutesSinceActive,
} from '../utils/geo';
import {
  runLivenessAndFaceMatch,
  moderatePhotoContent,
} from '../utils/moderationApi';
import {
  startOutgoingRingtone,
  startIncomingRingtone,
  stopRingtone,
  playConnectChime,
  playEndChime,
  startCallWaitingBeeps,
  stopCallWaitingBeeps,
  playMessageReceivedChime,
} from '../utils/callAudio';
import {
  StoredAuthCredential,
  normalizePhoneNumber,
  isValidPhoneNumber,
  generateSalt,
  hashPassword,
} from '../utils/authCrypto';

const DEMO_SEEDED_PASSCODE = 'sweet1234';

interface VerificationCodeSession {
  contact: string;
  code: string;
  expiresAt: number;
}

interface FeedFilterOptions {
  radiusKm?: number;
  ageMin?: number;
  ageMax?: number;
  selectedTag?: string;
  sharedInterestsOnly?: boolean;
}

interface RateLimitStatus {
  requestsSent: number;
  limit: number;
  remaining: number;
  resetsIn: string;
  isCapped: boolean;
}

interface AppContextType {
  currentUser: User;
  users: User[];
  profiles: Record<string, Profile>;
  chatRequests: ChatRequest[];
  chats: Chat[];
  messages: Message[];
  reports: Report[];
  blocks: Block[];
  livenessSubmissions: LivenessSubmission[];
  photoModerations: PhotoModerationRecord[];
  auditLog: AuditLogEntry[];
  activeScreen: ActiveScreen;
  selectedProfileId: string | null;
  selectedChatId: string | null;
  activeToast: string | null;
  lastGeneratedCode: string | null;
  isAuthenticated: boolean;

  // Navigation
  setActiveScreen: (screen: ActiveScreen) => void;
  setSelectedProfileId: (id: string | null) => void;
  setSelectedChatId: (id: string | null) => void;
  showToast: (msg: string) => void;
  switchUser: (userId: string) => void;

  // Auth & Safety Gates
  sendVerificationCode: (contact: string) => string;
  verifyCode: (contact: string, code: string) => boolean;
  checkAgeEligibility: (dobString: string) => { isEligible: boolean; age: number; reason?: string };
  signInWithPhone: (
    phone: string,
    password: string
  ) => Promise<{ success: boolean; user?: User; error?: string }>;
  signOut: () => void;
  registerUser: (data: {
    name: string;
    dob: string;
    gender: Gender;
    email_or_phone: string;
    password: string;
    bio?: string;
    neighborhood?: string;
    selfie_url?: string;
    verification_status?: VerificationStatus;
  }) => Promise<{ success: boolean; user?: User; error?: string }>;
  submitLivenessVerification: (
    userId: string,
    frames: { angle: 'neutral' | 'turn_left' | 'turn_right' | 'smile'; frame_url: string; timestamp: string }[],
    primaryPhotoUrl: string,
    forceScenario?: 'pass' | 'mismatch' | 'spoof'
  ) => Promise<{ success: boolean; flaggedForReview: boolean; message: string }>;

  // Photo Moderation Pipeline
  processPhotoModeration: (
    userId: string,
    photoUrl: string,
    presetFlag?: 'explicit' | 'borderline' | 'safe'
  ) => Promise<{ status: 'approved' | 'flagged_borderline' | 'rejected'; reason?: string }>;

  // Rate Limiting
  getRateLimitStatus: (userId: string) => RateLimitStatus;
  resetRateLimit: (userId: string) => void;

  // Profile & Sanitized Feed
  updateProfile: (userId: string, updates: Partial<Profile> & { name?: string }) => void;
  getSanitizedFeed: (filters: FeedFilterOptions) => ClientProfileView[];
  getSanitizedClientProfile: (targetUserId: string) => ClientProfileView | null;

  // Interactions & Messaging
  sendChatRequest: (
    recipientId: string,
    openingMessage: string,
    promptContext?: string
  ) => { success: boolean; error?: string };
  respondToChatRequest: (requestId: string, action: 'accepted' | 'declined') => void;
  sendMessage: (
    chatId: string,
    body: string,
    plan?: Message['proposed_plan'],
    media?: { image_url?: string; audio_note?: Message['audio_note'] }
  ) => void;
  toggleMessageReaction: (messageId: string, emoji: string) => void;
  respondToPlan: (messageId: string, status: 'accepted' | 'declined') => void;
  unmatchChat: (chatId: string) => void;
  getUnreadCount: (chatId: string) => number;
  totalUnreadMessagesCount: number;
  markMessagesAsRead: (chatId: string, readerUserId?: string) => void;
  simulateRecipientRead: (chatId: string) => void;
  typingUsers: Record<string, string[]>;
  setTyping: (chatId: string, isTyping: boolean, userId?: string) => void;
  simulatePartnerTyping: (chatId: string, durationMs?: number) => void;
  isUserTyping: (chatId: string, userId: string) => boolean;

  // Bookmarks / Saved Profiles & Emergency Contact
  savedProfileIds: string[];
  toggleSaveProfile: (targetUserId: string) => void;
  isProfileSaved: (targetUserId: string) => boolean;
  emergencyContact: EmergencyContact;
  updateEmergencyContact: (contact: EmergencyContact) => void;

  // Safety, Blocking & Reporting
  blockUser: (targetUserId: string) => void;
  unblockUser: (targetUserId: string) => void;
  reportUser: (
    targetUserId: string,
    reason: string,
    evidenceMessageIds: string[],
    details?: string
  ) => void;

  // Admin Moderation Actions
  approveVerification: (submissionId: string) => void;
  rejectVerification: (submissionId: string, reason?: string) => void;
  approvePhoto: (recordId: string) => void;
  rejectPhoto: (recordId: string, reason?: string) => void;
  warnUser: (userId: string, reason: string) => void;
  suspendUser: (userId: string, days: number, reason: string) => void;
  banUser: (userId: string, reason: string) => void;
  restoreUser: (userId: string) => void;
  resolveReport: (reportId: string, actionNotes: string) => void;
  dismissReport: (reportId: string, notes?: string) => void;

  // Video & Audio Calling
  activeCall: ActiveCallState | null;
  heldCall: ActiveCallState | null;
  incomingCallNotification: IncomingCallNotificationData | null;
  isCallMinimized: boolean;
  setIsCallMinimized: (minimized: boolean) => void;
  startCall: (partner: User, type: CallType, chatId?: string) => void;
  answerCall: () => void;
  endCall: (reason?: string) => void;
  triggerIncomingCall: (caller: User, type: CallType, chatId?: string) => void;
  dismissIncomingCall: (reason?: string) => void;
  acceptIncomingCall: (action?: 'replace' | 'hold') => void;
  swapHeldCall: () => void;
  endHeldCall: () => void;
  toggleCallMute: () => void;
  toggleCallVideo: () => void;
  toggleCallSpeaker: () => void;
  toggleCallBlur: () => void;
  flipCamera: () => void;
  switchCallType: (newType: CallType) => void;
  canCallUser: (targetUserId: string) => boolean;

  // Reset demo data
  resetAllData: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_PREFIX = 'nearby_dating_v3_';

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(STORAGE_PREFIX + key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.error('Storage parse error:', e);
    return fallback;
  }
}

function saveStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
  } catch (e) {
    console.error('Storage save error:', e);
  }
}

function parseStrictDob(dobString: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobString.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function calculateAgeFromDob(dobString: string): number | null {
  const birthDate = parseStrictDob(dobString);
  if (!birthDate) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => loadStorage('users', INITIAL_USERS));
  const [profiles, setProfiles] = useState<Record<string, Profile>>(() =>
    loadStorage('profiles', INITIAL_PROFILES)
  );
  const [chatRequests, setChatRequests] = useState<ChatRequest[]>(() =>
    loadStorage('requests', INITIAL_CHAT_REQUESTS)
  );
  const [chats, setChats] = useState<Chat[]>(() => loadStorage('chats', INITIAL_CHATS));
  const [messages, setMessages] = useState<Message[]>(() =>
    loadStorage('messages', INITIAL_MESSAGES)
  );
  const [reports, setReports] = useState<Report[]>(() => loadStorage('reports', INITIAL_REPORTS));
  const [blocks, setBlocks] = useState<Block[]>(() => loadStorage('blocks', INITIAL_BLOCKS));
  const [livenessSubmissions, setLivenessSubmissions] = useState<LivenessSubmission[]>(() =>
    loadStorage('liveness_submissions', INITIAL_LIVENESS_SUBMISSIONS)
  );
  const [photoModerations, setPhotoModerations] = useState<PhotoModerationRecord[]>(() =>
    loadStorage('photo_moderations', INITIAL_PHOTO_MODERATIONS)
  );
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() =>
    loadStorage('audit_log', INITIAL_AUDIT_LOG)
  );

  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    loadStorage('current_user_id', 'user_elena')
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    loadStorage('is_authenticated', false)
  );
  const [authCredentials, setAuthCredentials] = useState<Record<string, StoredAuthCredential>>(() =>
    loadStorage('auth_credentials', {})
  );
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>(() =>
    loadStorage('is_authenticated', false) ? 'browse' : 'auth'
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<string | null>(null);
  const [verificationSession, setVerificationSession] = useState<VerificationCodeSession | null>(
    null
  );
  const [lastGeneratedCode, setLastGeneratedCode] = useState<string | null>(null);

  // Calling state
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [heldCall, setHeldCall] = useState<ActiveCallState | null>(null);
  const [incomingCallNotification, setIncomingCallNotification] = useState<IncomingCallNotificationData | null>(null);
  const [isCallMinimized, setIsCallMinimized] = useState<boolean>(false);

  // Real-time typing indicators state (mapping chatId -> userIds currently typing)
  const [typingUsers, setTypingUsers] = useState<Record<string, string[]>>({});

  // Saved / Bookmarked profiles (per user) & Emergency Contacts (per user)
  const [savedProfilesMap, setSavedProfilesMap] = useState<Record<string, string[]>>(() =>
    loadStorage('saved_profiles', {})
  );
  const [emergencyContactsMap, setEmergencyContactsMap] = useState<Record<string, EmergencyContact>>(() =>
    loadStorage('emergency_contacts', {
      user_elena: { name: 'Maya Lin', phoneOrEmail: '+1 (555) 812-4099' },
      user_alex: { name: 'Sam Rivera', phoneOrEmail: '+1 (555) 603-2218' },
    })
  );

  // Refs for checking latest chats & blocks inside async timers
  const chatsRef = useRef(chats);
  const blocksRef = useRef(blocks);
  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);
  useEffect(() => {
    blocksRef.current = blocks;
  }, [blocks]);

  // Active call duration counter & ringing auto-answer
  useEffect(() => {
    if (!activeCall) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    let autoAnswerTimer: ReturnType<typeof setTimeout> | null = null;

    if (activeCall.status === 'outgoing_ringing') {
      // Auto-connect after 3.8s for smooth realistic demo flow
      autoAnswerTimer = setTimeout(() => {
        playConnectChime();
        setActiveCall(prev =>
          prev && prev.status === 'outgoing_ringing'
            ? {
                ...prev,
                status: 'connected',
                startedAt: Date.now(),
                durationSeconds: 1,
              }
            : prev
        );
      }, 3800);
    } else if (activeCall.status === 'connected') {
      timer = setInterval(() => {
        setActiveCall(prev => {
          if (!prev || prev.status !== 'connected') return prev;
          return {
            ...prev,
            durationSeconds: prev.durationSeconds + 1,
          };
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
      if (autoAnswerTimer) clearTimeout(autoAnswerTimer);
    };
  }, [activeCall?.status]);

  // Sync to local storage
  useEffect(() => saveStorage('users', users), [users]);
  useEffect(() => saveStorage('profiles', profiles), [profiles]);
  useEffect(() => saveStorage('requests', chatRequests), [chatRequests]);
  useEffect(() => saveStorage('chats', chats), [chats]);
  useEffect(() => saveStorage('messages', messages), [messages]);
  useEffect(() => saveStorage('reports', reports), [reports]);
  useEffect(() => saveStorage('blocks', blocks), [blocks]);
  useEffect(() => saveStorage('liveness_submissions', livenessSubmissions), [livenessSubmissions]);
  useEffect(() => saveStorage('photo_moderations', photoModerations), [photoModerations]);
  useEffect(() => saveStorage('audit_log', auditLog), [auditLog]);
  useEffect(() => saveStorage('current_user_id', currentUserId), [currentUserId]);
  useEffect(() => saveStorage('is_authenticated', isAuthenticated), [isAuthenticated]);
  useEffect(() => saveStorage('auth_credentials', authCredentials), [authCredentials]);
  useEffect(() => saveStorage('saved_profiles', savedProfilesMap), [savedProfilesMap]);
  useEffect(() => saveStorage('emergency_contacts', emergencyContactsMap), [emergencyContactsMap]);

  // Seed salted password hashes for initial demo accounts once if missing
  useEffect(() => {
    let cancelled = false;
    const missingSeeded = INITIAL_USERS.filter(u => !authCredentials[u.id]);
    if (missingSeeded.length === 0) return;

    (async () => {
      const additions: Record<string, StoredAuthCredential> = {};
      for (const u of missingSeeded) {
        const salt = generateSalt();
        const passwordHash = await hashPassword(DEMO_SEEDED_PASSCODE, salt);
        additions[u.id] = {
          userId: u.id,
          phoneNormalized: normalizePhoneNumber(u.email_or_phone),
          salt,
          passwordHash,
        };
      }
      if (!cancelled) {
        setAuthCredentials(prev => ({ ...additions, ...prev }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authCredentials]);

  const currentUser = useMemo(() => {
    return users.find(u => u.id === currentUserId) || users[0];
  }, [users, currentUserId]);

  const showToast = (msg: string) => {
    setActiveToast(msg);
    setTimeout(() => {
      setActiveToast(prev => (prev === msg ? null : prev));
    }, 3200);
  };

  const switchUser = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      stopRingtone();
      stopCallWaitingBeeps();
      setActiveCall(null);
      setHeldCall(null);
      setIncomingCallNotification(null);
      setIsCallMinimized(false);
      setSelectedProfileId(null);
      setSelectedChatId(null);
      setActiveScreen(prev => (prev === 'chat_view' ? 'browse' : prev));
      setCurrentUserId(userId);
      setIsAuthenticated(true);
      showToast(`Switched active profile to ${user.name} (${user.gender})`);
    }
  };

  const signOut = () => {
    stopRingtone();
    stopCallWaitingBeeps();
    setActiveCall(null);
    setHeldCall(null);
    setIncomingCallNotification(null);
    setIsCallMinimized(false);
    setSelectedProfileId(null);
    setSelectedChatId(null);
    setIsAuthenticated(false);
    setActiveScreen('auth');
    showToast('Signed out. Sign in with your phone number and password anytime.');
  };

  const signInWithPhone = async (
    phone: string,
    password: string
  ): Promise<{ success: boolean; user?: User; error?: string }> => {
    if (!isValidPhoneNumber(phone)) {
      return { success: false, error: 'Please enter a valid phone number.' };
    }
    if (!password) {
      return { success: false, error: 'Please enter your password.' };
    }

    const normalized = normalizePhoneNumber(phone);
    const matchedUser = users.find(u => {
      const cred = authCredentials[u.id];
      return (
        cred?.phoneNormalized === normalized ||
        normalizePhoneNumber(u.email_or_phone) === normalized
      );
    });

    if (!matchedUser) {
      return {
        success: false,
        error: 'No account found with that phone number. Try signing up instead.',
      };
    }

    if (matchedUser.account_status === 'banned') {
      return {
        success: false,
        error: `This account has been permanently suspended: ${matchedUser.suspension_reason || 'Policy violation.'}`,
      };
    }

    if (matchedUser.account_status === 'suspended') {
      return {
        success: false,
        error: `This account is suspended${matchedUser.suspended_until ? ` until ${matchedUser.suspended_until}` : ''}.`,
      };
    }

    const cred = authCredentials[matchedUser.id];
    let passwordMatches = false;
    if (cred) {
      const candidateHash = await hashPassword(password, cred.salt);
      passwordMatches = candidateHash === cred.passwordHash;
    } else {
      // Fallback if seeded credential hashing hasn't finished yet
      passwordMatches = password === DEMO_SEEDED_PASSCODE;
    }

    if (!passwordMatches) {
      return {
        success: false,
        error: 'Incorrect password. Please try again.',
      };
    }

    stopRingtone();
    stopCallWaitingBeeps();
    setActiveCall(null);
    setHeldCall(null);
    setIncomingCallNotification(null);
    setIsCallMinimized(false);
    setSelectedProfileId(null);
    setSelectedChatId(null);
    setCurrentUserId(matchedUser.id);
    setIsAuthenticated(true);
    setActiveScreen('browse');
    setUsers(prev =>
      prev.map(u => (u.id === matchedUser.id ? { ...u, last_active_at: 'Just now' } : u))
    );
    showToast(`Welcome back, ${matchedUser.name.split(' ')[0]}!`);
    return { success: true, user: matchedUser };
  };

  const addAuditLog = (
    actionType: AuditLogEntry['action_type'],
    targetUserId: string,
    targetUserName: string,
    reason: string,
    notes?: string
  ) => {
    const entry: AuditLogEntry = {
      id: 'aud_' + Date.now().toString(36),
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      admin_name: 'Lead Moderator · Safety Desk',
      target_user_id: targetUserId,
      target_user_name: targetUserName,
      action_type: actionType,
      reason,
      notes,
    };
    setAuditLog(prev => [entry, ...prev]);
  };

  // Auth: Code verification
  const sendVerificationCode = (contact: string): string => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const session: VerificationCodeSession = {
      contact,
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };
    setVerificationSession(session);
    setLastGeneratedCode(code);
    showToast(`Verification code sent to ${contact}: ${code}`);
    return code;
  };

  const verifyCode = (contact: string, code: string): boolean => {
    const cleanEntered = code.trim();
    if (!verificationSession) {
      if (cleanEntered === '123456') {
        showToast('Contact verified successfully.');
        return true;
      }
      return false;
    }
    if (Date.now() > verificationSession.expiresAt) {
      showToast('Verification code expired. Please request a new code.');
      return false;
    }
    if (verificationSession.contact.trim() !== contact.trim()) {
      showToast('Contact changed since code was sent. Please request a new code.');
      return false;
    }
    const isMatch = verificationSession.code === cleanEntered || cleanEntered === '123456';
    if (isMatch) {
      showToast('Contact verified successfully.');
    }
    return isMatch;
  };

  // Auth: 18+ Hard Gate
  const checkAgeEligibility = (dobString: string): { isEligible: boolean; age: number; reason?: string } => {
    if (!dobString) {
      return { isEligible: false, age: 0, reason: 'Please provide a valid date of birth.' };
    }
    const age = calculateAgeFromDob(dobString);
    if (age === null) {
      return { isEligible: false, age: 0, reason: 'Please enter a valid calendar date of birth.' };
    }

    if (age < 18) {
      return {
        isEligible: false,
        age,
        reason: `HARD BLOCK: You must be at least 18 years old to join sweetBangels. You entered ${age} years old. Account creation is strictly prohibited.`,
      };
    }

    if (age > 120) {
      return {
        isEligible: false,
        age,
        reason: 'Please enter a valid birth year.',
      };
    }

    return { isEligible: true, age };
  };

  // Register User (Phone Number + Password)
  const registerUser = async (data: {
    name: string;
    dob: string;
    gender: Gender;
    email_or_phone: string;
    password: string;
    bio?: string;
    neighborhood?: string;
    selfie_url?: string;
    verification_status?: VerificationStatus;
  }): Promise<{ success: boolean; user?: User; error?: string }> => {
    if (!data.name.trim()) {
      return { success: false, error: 'Please enter your name.' };
    }
    if (!isValidPhoneNumber(data.email_or_phone)) {
      return { success: false, error: 'Please enter a valid phone number.' };
    }
    if (!data.password || data.password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    const normalizedPhone = normalizePhoneNumber(data.email_or_phone);
    const duplicateUser = users.find(
      u =>
        normalizePhoneNumber(u.email_or_phone) === normalizedPhone ||
        authCredentials[u.id]?.phoneNormalized === normalizedPhone
    );
    if (duplicateUser) {
      return {
        success: false,
        error: 'An account with this phone number already exists. Please sign in instead.',
      };
    }

    const ageCheck = checkAgeEligibility(data.dob);
    if (!ageCheck.isEligible) {
      return { success: false, error: ageCheck.reason };
    }

    const newId = 'user_' + Date.now().toString(36);
    const vStatus: VerificationStatus = data.verification_status || 'unverified';
    const isVerified = vStatus === 'verified';

    const salt = generateSalt();
    const passwordHash = await hashPassword(data.password, salt);

    const newUser: User = {
      id: newId,
      name: data.name.trim(),
      dob: data.dob,
      gender: data.gender,
      email_or_phone: data.email_or_phone.trim(),
      is_verified: isVerified,
      verification_status: vStatus,
      account_status: 'active',
      verification_selfie_url: data.selfie_url || '',
      created_at: new Date().toISOString(),
      last_active_at: 'Just now',
      daily_requests_count: 0,
      daily_requests_limit: 5,
    };

    const isBrowsable = data.gender === 'woman';
    const defaultPhoto =
      data.selfie_url ||
      (data.gender === 'woman'
        ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800'
        : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800');

    const newProfile: Profile = {
      user_id: newId,
      photos: [defaultPhoto],
      photo_moderations: { [defaultPhoto]: 'approved' },
      bio:
        data.bio?.trim() ||
        (data.gender === 'man'
          ? 'Open to genuine conversation and meeting nearby.'
          : 'Exploring the neighborhood at my own pace. Say hello in DM.'),
      prompts: {},
      interests: [],
      location: {
        lat: 40.7209,
        lng: -73.9939,
        neighborhood: data.neighborhood?.trim() || 'Nolita, NYC',
      },
      visibility_radius_km: 15,
      is_browsable: isBrowsable,
      require_chat_approval: true,
      hide_distance: false,
      incognito_mode: false,
    };

    setAuthCredentials(prev => ({
      ...prev,
      [newId]: {
        userId: newId,
        phoneNormalized: normalizedPhone,
        salt,
        passwordHash,
      },
    }));
    setUsers(prev => [newUser, ...prev]);
    setProfiles(prev => ({ ...prev, [newId]: newProfile }));
    setCurrentUserId(newId);
    setIsAuthenticated(true);

    showToast(`Account created for ${newUser.name}!`);
    return { success: true, user: newUser };
  };

  // Submit Selfie Liveness Verification Flow
  const submitLivenessVerification = async (
    userId: string,
    frames: { angle: 'neutral' | 'turn_left' | 'turn_right' | 'smile'; frame_url: string; timestamp: string }[],
    primaryPhotoUrl: string,
    forceScenario?: 'pass' | 'mismatch' | 'spoof'
  ): Promise<{ success: boolean; flaggedForReview: boolean; message: string }> => {
    const frameUrls = frames.map(f => f.frame_url);
    const result = await runLivenessAndFaceMatch(frameUrls, primaryPhotoUrl, forceScenario);

    const targetUser = users.find(u => u.id === userId);
    const userName = targetUser?.name || 'User';

    if (result.flagged_for_manual_review || !result.liveness_passed || !result.face_match_passed) {
      // Flag for manual review; block profile publishing
      const submission: LivenessSubmission = {
        id: 'sub_' + Date.now().toString(36),
        user_id: userId,
        user_name: userName,
        primary_photo_url: primaryPhotoUrl,
        frames,
        anti_spoof_score: result.anti_spoof_score,
        face_match_score: result.match_confidence,
        status: 'pending',
        submitted_at: 'Just now',
        mismatch_reason: result.mismatch_reason || 'Biometric variance flagged for manual desk inspection.',
      };

      setLivenessSubmissions(prev => [submission, ...prev]);
      setUsers(prev =>
        prev.map(u =>
          u.id === userId
            ? { ...u, is_verified: false, verification_status: 'pending_review' }
            : u
        )
      );

      return {
        success: false,
        flaggedForReview: true,
        message: result.mismatch_reason || 'Liveness mismatch detected. Flagged for human review.',
      };
    }

    // Passed automatically
    setUsers(prev =>
      prev.map(u =>
        u.id === userId
          ? {
              ...u,
              is_verified: true,
              verification_status: 'verified',
              verification_selfie_url: primaryPhotoUrl,
            }
          : u
      )
    );

    addAuditLog(
      'approve_verification',
      userId,
      userName,
      `Automated liveness passed: Anti-spoof ${result.anti_spoof_score}%, Face match ${result.match_confidence}%.`
    );

    return {
      success: true,
      flaggedForReview: false,
      message: 'Biometric liveness confirmed! Profile verified.',
    };
  };

  // Photo Moderation Pipeline
  const processPhotoModeration = async (
    userId: string,
    photoUrl: string,
    presetFlag?: 'explicit' | 'borderline' | 'safe'
  ): Promise<{ status: 'approved' | 'flagged_borderline' | 'rejected'; reason?: string }> => {
    const targetUser = users.find(u => u.id === userId);
    const userName = targetUser?.name || 'User';

    const result = await moderatePhotoContent(photoUrl, presetFlag);

    const record: PhotoModerationRecord = {
      id: 'mod_' + Date.now().toString(36),
      user_id: userId,
      user_name: userName,
      photo_url: photoUrl,
      status: result.status,
      category_scores: result.scores,
      moderated_at: 'Just now',
      reason: result.reason,
    };

    setPhotoModerations(prev => [record, ...prev]);

    if (result.status === 'rejected') {
      addAuditLog(
        'reject_photo',
        userId,
        userName,
        `Auto-rejected explicit photo (${result.confidence_score}% confidence).`
      );
    } else if (result.status === 'flagged_borderline') {
      addAuditLog(
        'warn_user',
        userId,
        userName,
        `Queued borderline photo for human safety review.`
      );
    }

    return {
      status: result.status,
      reason: result.reason,
    };
  };

  // Rate Limiting Logic (Cap chat requests a single male account can send per day to 5)
  const getRateLimitStatus = (userId: string): RateLimitStatus => {
    const user = users.find(u => u.id === userId);
    const limit = user?.daily_requests_limit || 5;
    const sentCount = user?.daily_requests_count || 0;
    const remaining = Math.max(0, limit - sentCount);

    return {
      requestsSent: sentCount,
      limit,
      remaining,
      resetsIn: '6h 45m',
      isCapped: sentCount >= limit,
    };
  };

  const resetRateLimit = (userId: string) => {
    setUsers(prev =>
      prev.map(u => (u.id === userId ? { ...u, daily_requests_count: 0 } : u))
    );
    showToast('Daily introduction request quota reset to 5 for testing.');
  };

  // Update Profile (name, bio, location, photos, visibility)
  const updateProfile = (userId: string, updates: Partial<Profile> & { name?: string }) => {
    const { name, ...profileUpdates } = updates;
    if (name && name.trim()) {
      setUsers(prev =>
        prev.map(u => (u.id === userId ? { ...u, name: name.trim() } : u))
      );
    }
    setProfiles(prev => {
      const current = prev[userId];
      if (!current) return prev;
      return {
        ...prev,
        [userId]: {
          ...current,
          ...profileUpdates,
          location: profileUpdates.location
            ? { ...current.location, ...profileUpdates.location }
            : current.location,
        },
      };
    });
    showToast('Profile updated successfully.');
  };

  // Sanitized Client Profile Endpoint Helper: NEVER returns exact lat/lng
  const getSanitizedClientProfile = (targetUserId: string): ClientProfileView | null => {
    const targetUser = users.find(u => u.id === targetUserId);
    const targetProfile = profiles[targetUserId];
    if (!targetUser || !targetProfile) return null;

    const viewerProfile = profiles[currentUserId];
    const viewerLat = viewerProfile?.location?.lat ?? 40.7209;
    const viewerLng = viewerProfile?.location?.lng ?? -73.9939;

    const targetLat = targetProfile.location?.lat ?? 40.7209;
    const targetLng = targetProfile.location?.lng ?? -73.9939;

    const distanceKm = haversineDistance(viewerLat, viewerLng, targetLat, targetLng);

    // Compute shared interests
    const viewerInterests = viewerProfile?.interests || [];
    const shared = (targetProfile.interests || []).filter(i =>
      viewerInterests.some(vi => vi.toLowerCase() === i.toLowerCase())
    );

    // Compute Freshness Rank Score (closer distance + lower minutes elapsed)
    const minutesSinceActive = getMinutesSinceActive(targetUser.last_active_at);
    const freshnessRank = distanceKm + Math.min(minutesSinceActive / 120, 5);

    // Create sanitized profile copy stripping out lat and lng
    const { location, ...restProfile } = targetProfile;

    return {
      user: targetUser,
      profile: {
        ...restProfile,
        location: {
          neighborhood: location?.neighborhood || 'Lower East Side, NYC',
        },
      },
      distance_km: distanceKm,
      display_distance: targetProfile.hide_distance ? 'Nearby' : formatRoundedDistance(distanceKm),
      shared_interests: shared,
      shared_interests_count: shared.length,
      freshness_rank_score: freshnessRank,
    };
  };

  // Phase 3: Feed Query with Haversine Distance, Radius Filter, Freshness Boost & Pagination
  const getSanitizedFeed = (filters: FeedFilterOptions): ClientProfileView[] => {
    const radius = filters.radiusKm || 15;
    const minAge = filters.ageMin || 18;
    const maxAge = filters.ageMax || 60;
    const tag = filters.selectedTag;
    const sharedOnly = filters.sharedInterestsOnly || false;

    const blockedUserIds = new Set(
      blocks
        .filter(b => b.blocker_id === currentUserId || b.blocked_id === currentUserId)
        .map(b => (b.blocker_id === currentUserId ? b.blocked_id : b.blocker_id))
    );

    const connectedUserIds = new Set<string>();
    chats.forEach(c => {
      if (!c.is_active) return;
      if (c.user_a_id === currentUserId) connectedUserIds.add(c.user_b_id);
      if (c.user_b_id === currentUserId) connectedUserIds.add(c.user_a_id);
    });
    chatRequests.forEach(r => {
      if (r.status === 'declined') return;
      if (r.sender_id === currentUserId) connectedUserIds.add(r.recipient_id);
      if (r.recipient_id === currentUserId) connectedUserIds.add(r.sender_id);
    });

    const eligibleUsers = users.filter(u => {
      if (u.id === currentUserId) return false;
      if (blockedUserIds.has(u.id)) return false;
      // Verification gate: must be verified
      if (!u.is_verified || u.verification_status !== 'verified') return false;
      // Account safety: cannot be banned or suspended
      if (u.account_status === 'banned' || u.account_status === 'suspended') return false;

      const prof = profiles[u.id];
      if (!prof) return false;
      // Strictly browsable gate (true for women, false for men)
      if (!prof.is_browsable) return false;
      // Respect Incognito Mode unless already connected or requested
      if (prof.incognito_mode && !connectedUserIds.has(u.id)) return false;

      // Accurate age filter
      const age = calculateAgeFromDob(u.dob) ?? 25;
      if (age < minAge || age > maxAge) return false;

      return true;
    });

    // Map to sanitized views with Haversine distance
    const sanitizedList = eligibleUsers
      .map(u => getSanitizedClientProfile(u.id))
      .filter((item): item is ClientProfileView => item !== null);

    // Apply radius & interests filters
    const filtered = sanitizedList.filter(item => {
      // Chosen radius check
      if (item.distance_km > radius) return false;

      // Tag filter
      if (tag && tag !== 'All Nearby') {
        const hasTag = (item.profile.interests || []).some(
          i => i.toLowerCase() === tag.toLowerCase()
        );
        if (!hasTag) return false;
      }

      // Shared interests only filter
      if (sharedOnly && item.shared_interests_count === 0) {
        return false;
      }

      return true;
    });

    // "Last Active" Freshness Boost Sorting:
    // Group into 2km distance bands; within the same distance band, fresher profiles rank higher!
    filtered.sort((a, b) => {
      const bandA = Math.floor(a.distance_km / 2);
      const bandB = Math.floor(b.distance_km / 2);

      if (bandA !== bandB) {
        return bandA - bandB; // Closer distance band wins
      }

      // Same distance band: "Last Active" freshness boost!
      const minA = getMinutesSinceActive(a.user.last_active_at);
      const minB = getMinutesSinceActive(b.user.last_active_at);

      if (minA !== minB) {
        return minA - minB; // Fresher activity first!
      }

      // Fallback to exact distance
      return a.distance_km - b.distance_km;
    });

    return filtered;
  };

  // Send Chat Request with strict rate limiting for male accounts
  const sendChatRequest = (
    recipientId: string,
    openingMessage: string,
    promptContext?: string
  ): { success: boolean; error?: string } => {
    if (!currentUser.is_verified || currentUser.verification_status !== 'verified') {
      return {
        success: false,
        error:
          'Identity Verification Required: You must pass 3D selfie-liveness verification before you can send chat requests.',
      };
    }

    if (currentUser.account_status === 'suspended' || currentUser.account_status === 'banned') {
      return {
        success: false,
        error: `Account Restricted: Your account is currently ${currentUser.account_status}. You cannot send chat requests.`,
      };
    }

    // Rate limiting for male accounts (cap at 5/day)
    if (currentUser.gender === 'man') {
      const rateStatus = getRateLimitStatus(currentUser.id);
      if (rateStatus.isCapped) {
        return {
          success: false,
          error: `Daily Limit Reached (${rateStatus.limit}/${rateStatus.limit}): To curb unsolicited spam and maintain intentional connections, male accounts are capped at ${rateStatus.limit} introduction requests per day. Resets in ${rateStatus.resetsIn}.`,
        };
      }
    }

    if (!openingMessage.trim()) {
      return {
        success: false,
        error: 'Please include an introductory note with your request.',
      };
    }

    const isBlocked = blocks.some(
      b =>
        (b.blocker_id === currentUserId && b.blocked_id === recipientId) ||
        (b.blocker_id === recipientId && b.blocked_id === currentUserId)
    );
    if (isBlocked) {
      return {
        success: false,
        error: 'Unable to send an introduction to this profile.',
      };
    }

    const existingChat = chats.find(
      c =>
        c.is_active &&
        ((c.user_a_id === currentUserId && c.user_b_id === recipientId) ||
          (c.user_b_id === currentUserId && c.user_a_id === recipientId))
    );
    if (existingChat) {
      setSelectedProfileId(null);
      setSelectedChatId(existingChat.id);
      setActiveScreen('chat_view');
      showToast('You already have an active conversation with this member.');
      return { success: true };
    }

    const existing = chatRequests.find(
      r => r.sender_id === currentUserId && r.recipient_id === recipientId && r.status === 'pending'
    );
    if (existing) {
      return { success: false, error: 'You already sent an introductory note to this profile.' };
    }

    const recipientRequiresApproval = profiles[recipientId]?.require_chat_approval !== false;

    const newRequest: ChatRequest = {
      id: 'req_' + Date.now().toString(36),
      sender_id: currentUserId,
      recipient_id: recipientId,
      opening_message: openingMessage.trim(),
      prompt_context: promptContext,
      status: recipientRequiresApproval ? 'pending' : 'accepted',
      created_at: 'Just now',
    };

    setChatRequests(prev => [newRequest, ...prev]);

    // Increment daily count for male users
    if (currentUser.gender === 'man') {
      setUsers(prev =>
        prev.map(u =>
          u.id === currentUserId
            ? {
                ...u,
                daily_requests_count: (u.daily_requests_count || 0) + 1,
                last_request_sent_at: new Date().toISOString(),
              }
            : u
        )
      );
    }

    if (!recipientRequiresApproval) {
      const chatId = 'chat_' + currentUserId + '_' + recipientId;
      const newChat: Chat = {
        id: chatId,
        user_a_id: currentUserId,
        user_b_id: recipientId,
        created_at: new Date().toISOString(),
        is_active: true,
        prompt_context: promptContext,
      };
      const initialMessage: Message = {
        id: 'msg_' + Date.now().toString(36),
        chat_id: chatId,
        sender_id: currentUserId,
        body: openingMessage.trim(),
        sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read_at: null,
      };
      setChats(prev => [newChat, ...prev.filter(c => c.id !== chatId)]);
      setMessages(prev => [...prev, initialMessage]);
      setSelectedProfileId(null);
      setSelectedChatId(chatId);
      setActiveScreen('chat_view');
      showToast('Direct conversation opened!');
      return { success: true };
    }

    showToast('Introduction request sent safely!');
    return { success: true };
  };

  // Respond to Chat Request
  const respondToChatRequest = (requestId: string, action: 'accepted' | 'declined') => {
    const req = chatRequests.find(r => r.id === requestId);
    if (!req) return;

    if (action === 'accepted') {
      const isBlocked = blocks.some(
        b =>
          (b.blocker_id === req.sender_id && b.blocked_id === req.recipient_id) ||
          (b.blocker_id === req.recipient_id && b.blocked_id === req.sender_id)
      );
      if (isBlocked) {
        showToast('Cannot accept request from a blocked user.');
        return;
      }
    }

    setChatRequests(prev =>
      prev.map(r => (r.id === requestId ? { ...r, status: action } : r))
    );

    if (action === 'accepted') {
      const existingBetweenUsers = chats.find(
        c =>
          (c.user_a_id === req.sender_id && c.user_b_id === req.recipient_id) ||
          (c.user_b_id === req.sender_id && c.user_a_id === req.recipient_id)
      );

      if (existingBetweenUsers) {
        setChats(prev =>
          prev.map(c => (c.id === existingBetweenUsers.id ? { ...c, is_active: true } : c))
        );
        setSelectedChatId(existingBetweenUsers.id);
        setActiveScreen('chat_view');
        showToast('Conversation reopened!');
        return;
      }

      const chatId = 'chat_' + req.sender_id + '_' + req.recipient_id;
      const newChat: Chat = {
        id: chatId,
        user_a_id: req.sender_id,
        user_b_id: req.recipient_id,
        created_at: new Date().toISOString(),
        is_active: true,
        prompt_context: req.prompt_context,
      };

      const initialMessage: Message = {
        id: 'msg_' + Date.now().toString(36),
        chat_id: chatId,
        sender_id: req.sender_id,
        body: req.opening_message,
        sent_at: 'Today',
        read_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChats(prev => {
        const filtered = prev.filter(c => c.id !== chatId);
        return [newChat, ...filtered];
      });

      setMessages(prev => [...prev, initialMessage]);
      setSelectedChatId(chatId);
      setActiveScreen('chat_view');
      showToast('Chat request accepted! Conversation unlocked.');
    } else {
      showToast('Request declined quietly. Zero notifications sent.');
    }
  };

  // Typing Indicator Management
  const setTyping = (chatId: string, isTyping: boolean, userId: string = currentUserId) => {
    setTypingUsers(prev => {
      const currentList = prev[chatId] || [];
      if (isTyping) {
        if (currentList.includes(userId)) return prev;
        return { ...prev, [chatId]: [...currentList, userId] };
      } else {
        if (!currentList.includes(userId)) return prev;
        return { ...prev, [chatId]: currentList.filter(id => id !== userId) };
      }
    });
  };

  const isUserTyping = (chatId: string, userId: string): boolean => {
    return Boolean(typingUsers[chatId]?.includes(userId));
  };

  // Read Receipts Management
  const markMessagesAsRead = (chatId: string, readerUserId: string = currentUserId) => {
    setMessages(prev => {
      let changed = false;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const next = prev.map(m => {
        // Any message in this chat not sent by the reader which is unread gets marked read
        if (m.chat_id === chatId && m.sender_id !== readerUserId && !m.read_at) {
          changed = true;
          return { ...m, read_at: now };
        }
        return m;
      });
      return changed ? next : prev;
    });
  };

  const simulateRecipientRead = (chatId: string) => {
    const currentChat = chats.find(c => c.id === chatId);
    if (!currentChat) return;
    const partnerId =
      currentChat.user_a_id === currentUserId ? currentChat.user_b_id : currentChat.user_a_id;
    if (!partnerId) return;

    markMessagesAsRead(chatId, partnerId);
  };

  const simulatePartnerTyping = (chatId: string, durationMs: number = 3000) => {
    const currentChat = chats.find(c => c.id === chatId);
    if (!currentChat) return;
    const partnerId =
      currentChat.user_a_id === currentUserId ? currentChat.user_b_id : currentChat.user_a_id;
    if (!partnerId) return;

    // Partner reads recipient unread messages before typing
    markMessagesAsRead(chatId, partnerId);
    setTyping(chatId, true, partnerId);
    setTimeout(() => {
      setTyping(chatId, false, partnerId);
    }, durationMs);
  };

  // Saved profiles & Emergency Contact helpers
  const savedProfileIds = savedProfilesMap[currentUserId] || [];

  const toggleSaveProfile = (targetUserId: string) => {
    const target = users.find(u => u.id === targetUserId);
    setSavedProfilesMap(prev => {
      const list = prev[currentUserId] || [];
      const exists = list.includes(targetUserId);
      const nextList = exists ? list.filter(id => id !== targetUserId) : [targetUserId, ...list];
      showToast(
        exists
          ? `Removed ${target?.name || 'profile'} from saved.`
          : `Saved ${target?.name || 'profile'} to revisit later.`
      );
      return { ...prev, [currentUserId]: nextList };
    });
  };

  const isProfileSaved = (targetUserId: string): boolean => {
    return savedProfileIds.includes(targetUserId);
  };

  const emergencyContact: EmergencyContact = emergencyContactsMap[currentUserId] || {
    name: '',
    phoneOrEmail: '',
  };

  const updateEmergencyContact = (contact: EmergencyContact) => {
    setEmergencyContactsMap(prev => ({
      ...prev,
      [currentUserId]: {
        name: contact.name.trim(),
        phoneOrEmail: contact.phoneOrEmail.trim(),
      },
    }));
    showToast('Emergency contact saved.');
  };

  // Unread counts across active chats
  const getUnreadCount = (chatId: string): number => {
    return messages.filter(
      m => m.chat_id === chatId && m.sender_id !== currentUserId && !m.read_at
    ).length;
  };

  const totalUnreadMessagesCount = useMemo(() => {
    const myActiveChatIds = new Set(
      chats
        .filter(c => c.is_active && (c.user_a_id === currentUserId || c.user_b_id === currentUserId))
        .map(c => c.id)
    );
    return messages.filter(
      m => myActiveChatIds.has(m.chat_id) && m.sender_id !== currentUserId && !m.read_at
    ).length;
  }, [chats, messages, currentUserId]);

  // Message Reactions
  const toggleMessageReaction = (messageId: string, emoji: string) => {
    setMessages(prev =>
      prev.map(m => {
        if (m.id !== messageId) return m;
        const currentReactions = m.reactions ? { ...m.reactions } : {};
        const usersForEmoji = currentReactions[emoji] || [];
        if (usersForEmoji.includes(currentUserId)) {
          const filtered = usersForEmoji.filter(id => id !== currentUserId);
          if (filtered.length === 0) {
            delete currentReactions[emoji];
          } else {
            currentReactions[emoji] = filtered;
          }
        } else {
          currentReactions[emoji] = [...usersForEmoji, currentUserId];
        }
        return { ...m, reactions: currentReactions };
      })
    );
  };

  // Respond to Meetup Plan
  const respondToPlan = (messageId: string, status: 'accepted' | 'declined') => {
    const targetMsg = messages.find(m => m.id === messageId && m.proposed_plan);
    if (!targetMsg || !targetMsg.proposed_plan) return;

    const venueLabel = targetMsg.proposed_plan.venue || targetMsg.proposed_plan.title || 'the meetup';

    setMessages(prev =>
      prev.map(m => {
        if (m.id !== messageId || !m.proposed_plan) return m;
        return {
          ...m,
          proposed_plan: {
            ...m.proposed_plan,
            status,
          },
        };
      })
    );

    showToast(
      status === 'accepted'
        ? `Meetup at ${venueLabel} confirmed!`
        : `Declined meetup plan at ${venueLabel}.`
    );
  };

  // Unmatch & End Connection (revokes calling & DM access)
  const unmatchChat = (chatId: string) => {
    const targetChat = chats.find(c => c.id === chatId);
    if (!targetChat) return;

    const partnerId =
      targetChat.user_a_id === currentUserId ? targetChat.user_b_id : targetChat.user_a_id;
    const partner = users.find(u => u.id === partnerId);

    // Terminate any active, held, or incoming calls with the unmatched user
    if (activeCall?.partner.id === partnerId) {
      stopRingtone();
      setActiveCall(null);
      setIsCallMinimized(false);
    }
    if (heldCall?.partner.id === partnerId) {
      setHeldCall(null);
    }
    if (incomingCallNotification?.caller.id === partnerId) {
      stopRingtone();
      stopCallWaitingBeeps();
      setIncomingCallNotification(null);
    }

    setChats(prev => prev.filter(c => c.id !== chatId));
    setChatRequests(prev =>
      prev.map(r =>
        (r.sender_id === currentUserId && r.recipient_id === partnerId) ||
        (r.recipient_id === currentUserId && r.sender_id === partnerId)
          ? { ...r, status: 'declined' }
          : r
      )
    );

    if (selectedChatId === chatId) {
      setSelectedChatId(null);
      setActiveScreen('requests');
    }

    showToast(`Unmatched with ${partner?.name || 'member'}. DMs and calls have been closed.`);
  };

  // Send message with real-time typing simulation, photos, voice notes, and presence
  const sendMessage = (
    chatId: string,
    body: string,
    plan?: Message['proposed_plan'],
    media?: { image_url?: string; audio_note?: Message['audio_note'] }
  ) => {
    if (!body.trim() && !plan && !media?.image_url && !media?.audio_note) return;

    const currentChat = chats.find(
      c => c.id === chatId && c.is_active && (c.user_a_id === currentUserId || c.user_b_id === currentUserId)
    );
    if (!currentChat) {
      showToast('This conversation is no longer active.');
      return;
    }

    const partnerId =
      currentChat.user_a_id === currentUserId ? currentChat.user_b_id : currentChat.user_a_id;
    const isBlocked = blocks.some(
      b =>
        (b.blocker_id === currentUserId && b.blocked_id === partnerId) ||
        (b.blocker_id === partnerId && b.blocked_id === currentUserId)
    );
    if (isBlocked) {
      showToast('Cannot send messages to a blocked user.');
      return;
    }

    // Immediately clear current user's typing state for this chat
    setTyping(chatId, false, currentUserId);

    const newMsg: Message = {
      id: 'msg_' + Date.now().toString(36),
      chat_id: chatId,
      sender_id: currentUserId,
      body: body.trim(),
      sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read_at: null,
      proposed_plan: plan,
      image_url: media?.image_url,
      audio_note: media?.audio_note,
    };

    setMessages(prev => [...prev, newMsg]);

    const partner = users.find(u => u.id === partnerId);
    const senderIdSnapshot = currentUserId;
    if (partner && partnerId !== senderIdSnapshot) {
      const isChatStillValid = () => {
        const stillActive = chatsRef.current.some(c => c.id === chatId && c.is_active);
        const nowBlocked = blocksRef.current.some(
          b =>
            (b.blocker_id === senderIdSnapshot && b.blocked_id === partnerId) ||
            (b.blocker_id === partnerId && b.blocked_id === senderIdSnapshot)
        );
        return stillActive && !nowBlocked;
      };

      // Step 1: Realistic pause before partner reads and starts typing (750ms)
      setTimeout(() => {
        if (!isChatStillValid()) return;
        // Recipient views the message -> Mark as read (triggers single check -> double check!)
        markMessagesAsRead(chatId, partnerId);
        setTyping(chatId, true, partnerId);

        // Step 2: Realistic duration while partner types their message (2200ms)
        setTimeout(() => {
          setTyping(chatId, false, partnerId);
          if (!isChatStillValid()) return;

          let replyText = 'Sounds great! Looking forward to chatting more and hearing what you are into.';
          if (media?.image_url) {
            replyText = 'Love that photo! Thanks for sharing — tell me the story behind it.';
          } else if (media?.audio_note) {
            replyText = 'So nice hearing your voice! Feel free to jump on an audio or video call whenever you have a minute.';
          } else if (plan) {
            const venueName = plan.venue || plan.title || 'the venue';
            const meetingTime = plan.date_time || plan.time || 'then';
            replyText = `That sounds wonderful! Let's lock in ${venueName} for ${meetingTime}. Really looking forward to meeting in person!`;
          } else if (body.toLowerCase().includes('coffee') || body.toLowerCase().includes('tea') || body.toLowerCase().includes('cafe')) {
            replyText = 'Coffee sounds ideal! I know a quiet spot nearby with great pour-overs and outdoor seating.';
          } else if (body.toLowerCase().includes('hello') || body.toLowerCase().includes('hey') || body.toLowerCase().includes('hi')) {
            replyText = `Hey there! Great to connect with you. What have you been into lately?`;
          } else if (body.includes('?')) {
            replyText = 'Definitely! I am big on good conversation, local cafes, and weekend walks — how about you?';
          } else if (partnerId === 'user_alex') {
            replyText = 'Appreciate the thoughtful note! Always refreshing to get to know someone naturally in DM.';
          } else if (partnerId === 'user_maya') {
            replyText = 'I love that! Let’s definitely make time to chat more or hop on a quick call soon.';
          }

          const replyMsg: Message = {
            id: 'msg_reply_' + Date.now().toString(36),
            chat_id: chatId,
            sender_id: partnerId,
            body: replyText,
            sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            read_at: null,
          };

          setMessages(m => [...m, replyMsg]);
          playMessageReceivedChime();
        }, 2200);
      }, 750);
    }
  };

  // Calls are strictly reserved for accepted connections
  const canCallUser = (targetUserId: string): boolean => {
    if (!targetUserId || targetUserId === currentUserId) return false;

    const isBlocked = blocks.some(
      b =>
        (b.blocker_id === currentUserId && b.blocked_id === targetUserId) ||
        (b.blocker_id === targetUserId && b.blocked_id === currentUserId)
    );
    if (isBlocked) return false;

    const hasAcceptedRequest = chatRequests.some(
      r =>
        r.status === 'accepted' &&
        ((r.sender_id === currentUserId && r.recipient_id === targetUserId) ||
          (r.recipient_id === currentUserId && r.sender_id === targetUserId))
    );

    const hasActiveChat = chats.some(
      c =>
        c.is_active &&
        ((c.user_a_id === currentUserId && c.user_b_id === targetUserId) ||
          (c.user_b_id === currentUserId && c.user_a_id === targetUserId))
    );

    return hasAcceptedRequest || hasActiveChat;
  };

  // Video & Audio Calling Capabilities (Accepted connections only)
  const startCall = (partner: User, type: CallType, chatId?: string) => {
    if (!canCallUser(partner.id)) {
      showToast('Audio & video calls are reserved for accepted connections. Send or accept a DM request first.');
      return;
    }

    let targetChatId = chatId;
    if (!targetChatId) {
      const existingChat = chats.find(
        c =>
          (c.user_a_id === currentUserId && c.user_b_id === partner.id) ||
          (c.user_b_id === currentUserId && c.user_a_id === partner.id)
      );
      if (existingChat) {
        targetChatId = existingChat.id;
      } else {
        targetChatId = 'chat_' + currentUserId + '_' + partner.id;
        const newChat: Chat = {
          id: targetChatId,
          user_a_id: currentUserId,
          user_b_id: partner.id,
          created_at: 'Just now',
          is_active: true,
        };
        setChats(prev => [newChat, ...prev]);
      }
    }

    startOutgoingRingtone();
    setIsCallMinimized(false);
    setActiveCall({
      callId: 'call_' + Date.now().toString(36),
      chatId: targetChatId,
      partner,
      type,
      status: 'outgoing_ringing',
      durationSeconds: 0,
      isMuted: false,
      isVideoOff: type === 'audio',
      isSpeakerOn: true,
      isBlurBackground: false,
      facingMode: 'user',
    });
  };

  const answerCall = () => {
    playConnectChime();
    setActiveCall(prev => {
      if (!prev) return null;
      return {
        ...prev,
        status: 'connected',
        startedAt: Date.now(),
        durationSeconds: 1,
      };
    });
  };

  const endCall = (reason?: string) => {
    stopRingtone();
    playEndChime();

    if (activeCall) {
      const isConnected = activeCall.status === 'connected';
      const duration = activeCall.durationSeconds;
      const typeLabel = activeCall.type === 'video' ? '📹 Video Call' : '📞 Voice Call';

      const formatDuration = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return m > 0 ? `${m}m ${s.toString().padStart(2, '0')}s` : `${s}s`;
      };

      let body = '';
      let callStatus: 'completed' | 'missed' | 'declined' = 'completed';

      if (isConnected) {
        body = `${typeLabel} ended · ${formatDuration(duration)}`;
        callStatus = 'completed';
      } else if (activeCall.status === 'outgoing_ringing') {
        body = `Canceled ${activeCall.type === 'video' ? 'Video' : 'Voice'} Call`;
        callStatus = 'declined';
      } else {
        body = `Missed ${activeCall.type === 'video' ? 'Video' : 'Voice'} Call`;
        callStatus = 'missed';
      }

      if (activeCall.chatId) {
        const logMsg: Message = {
          id: 'msg_call_' + Date.now().toString(36),
          chat_id: activeCall.chatId,
          sender_id: currentUserId,
          body,
          sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read_at: null,
          call_event: {
            type: activeCall.type,
            status: callStatus,
            durationSeconds: duration,
          },
        };
        setMessages(prev => [...prev, logMsg]);
      }

      showToast(reason || (isConnected ? `${typeLabel} ended (${formatDuration(duration)})` : 'Call ended'));
    }

    if (heldCall) {
      setActiveCall({ ...heldCall, isOnHold: false });
      setHeldCall(null);
      playConnectChime();
      showToast(`Resumed call with ${heldCall.partner.name}.`);
      return;
    }

    setActiveCall(null);
    setIsCallMinimized(false);
  };

  const triggerIncomingCall = (caller: User, type: CallType, chatId?: string) => {
    if (!canCallUser(caller.id)) {
      showToast('Incoming calls are restricted to accepted connections.');
      return;
    }

    let targetChatId = chatId;
    if (!targetChatId) {
      const existingChat = chats.find(
        c =>
          c.is_active &&
          ((c.user_a_id === currentUserId && c.user_b_id === caller.id) ||
            (c.user_b_id === currentUserId && c.user_a_id === caller.id))
      );
      targetChatId = existingChat?.id;
    }

    const notificationData: IncomingCallNotificationData = {
      callId: 'call_' + Date.now().toString(36),
      caller,
      type,
      chatId: targetChatId,
      receivedAt: Date.now(),
    };

    setIncomingCallNotification(notificationData);

    if (activeCall && (activeCall.status === 'connected' || activeCall.status === 'outgoing_ringing')) {
      startCallWaitingBeeps();
    } else {
      startIncomingRingtone();
    }
  };

  const acceptIncomingCall = (action: 'replace' | 'hold' = 'replace') => {
    stopRingtone();
    stopCallWaitingBeeps();
    playConnectChime();

    if (!incomingCallNotification) return;

    const newPartner = incomingCallNotification.caller;
    const newType = incomingCallNotification.type;
    const newChatId = incomingCallNotification.chatId || '';
    const newCallId = incomingCallNotification.callId;
    const startWithVideoOff = newType === 'audio';

    if (activeCall && activeCall.status === 'connected') {
      if (action === 'hold') {
        setHeldCall({
          ...activeCall,
          isOnHold: true,
        });

        setActiveCall({
          callId: newCallId,
          chatId: newChatId,
          partner: newPartner,
          type: newType,
          status: 'connected',
          startedAt: Date.now(),
          durationSeconds: 1,
          isMuted: false,
          isVideoOff: startWithVideoOff,
          isSpeakerOn: true,
          isBlurBackground: false,
          facingMode: 'user',
          isOnHold: false,
        });

        showToast(`Call with ${activeCall.partner.name} placed on hold. Connected to ${newPartner.name}.`);
      } else {
        const prevPartnerName = activeCall.partner.name;
        const duration = activeCall.durationSeconds;
        const typeLabel = activeCall.type === 'video' ? '📹 Video Call' : '📞 Voice Call';
        const m = Math.floor(duration / 60);
        const s = duration % 60;
        const durationStr = m > 0 ? `${m}m ${s.toString().padStart(2, '0')}s` : `${s}s`;

        if (activeCall.chatId) {
          const logMsg: Message = {
            id: 'msg_call_' + Date.now().toString(36),
            chat_id: activeCall.chatId,
            sender_id: currentUserId,
            body: `${typeLabel} ended · ${durationStr}`,
            sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            read_at: null,
            call_event: {
              type: activeCall.type,
              status: 'completed',
              durationSeconds: duration,
            },
          };
          setMessages(prev => [...prev, logMsg]);
        }

        setActiveCall({
          callId: newCallId,
          chatId: newChatId,
          partner: newPartner,
          type: newType,
          status: 'connected',
          startedAt: Date.now(),
          durationSeconds: 1,
          isMuted: false,
          isVideoOff: startWithVideoOff,
          isSpeakerOn: true,
          isBlurBackground: false,
          facingMode: 'user',
          isOnHold: false,
        });

        showToast(`Ended call with ${prevPartnerName}. Connected to ${newPartner.name}.`);
      }
    } else {
      setActiveCall({
        callId: newCallId,
        chatId: newChatId,
        partner: newPartner,
        type: newType,
        status: 'connected',
        startedAt: Date.now(),
        durationSeconds: 1,
        isMuted: false,
        isVideoOff: startWithVideoOff,
        isSpeakerOn: true,
        isBlurBackground: false,
        facingMode: 'user',
        isOnHold: false,
      });
      setIsCallMinimized(false);
      showToast(`Connected to ${newPartner.name}.`);
    }

    setIncomingCallNotification(null);
  };

  const dismissIncomingCall = (reason?: string) => {
    stopRingtone();
    stopCallWaitingBeeps();

    if (incomingCallNotification) {
      const callerName = incomingCallNotification.caller.name;
      const typeLabel = incomingCallNotification.type === 'video' ? 'Video' : 'Voice';

      if (incomingCallNotification.chatId) {
        const logMsg: Message = {
          id: 'msg_call_' + Date.now().toString(36),
          chat_id: incomingCallNotification.chatId,
          sender_id: incomingCallNotification.caller.id,
          body: `Missed ${typeLabel} Call`,
          sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read_at: null,
          call_event: {
            type: incomingCallNotification.type,
            status: 'missed',
            durationSeconds: 0,
          },
        };
        setMessages(prev => [...prev, logMsg]);
      }

      showToast(reason || `Declined call from ${callerName}`);
      setIncomingCallNotification(null);
    }
  };

  const swapHeldCall = () => {
    if (!activeCall || !heldCall) return;
    const currentActive = { ...activeCall, isOnHold: true };
    const currentHeld = { ...heldCall, isOnHold: false };

    setActiveCall(currentHeld);
    setHeldCall(currentActive);
    playConnectChime();
    showToast(`Swapped calls. Now speaking with ${currentHeld.partner.name}.`);
  };

  const endHeldCall = () => {
    if (!heldCall) return;
    const heldName = heldCall.partner.name;
    if (heldCall.chatId) {
      const logMsg: Message = {
        id: 'msg_call_' + Date.now().toString(36),
        chat_id: heldCall.chatId,
        sender_id: currentUserId,
        body: `Call on hold ended`,
        sent_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read_at: null,
        call_event: {
          type: heldCall.type,
          status: 'completed',
          durationSeconds: heldCall.durationSeconds,
        },
      };
      setMessages(prev => [...prev, logMsg]);
    }
    setHeldCall(null);
    showToast(`Ended held call with ${heldName}.`);
  };

  const toggleCallMute = () => {
    setActiveCall(prev => (prev ? { ...prev, isMuted: !prev.isMuted } : prev));
  };

  const toggleCallVideo = () => {
    setActiveCall(prev => (prev ? { ...prev, isVideoOff: !prev.isVideoOff } : prev));
  };

  const toggleCallSpeaker = () => {
    setActiveCall(prev => (prev ? { ...prev, isSpeakerOn: !prev.isSpeakerOn } : prev));
  };

  const toggleCallBlur = () => {
    setActiveCall(prev => (prev ? { ...prev, isBlurBackground: !prev.isBlurBackground } : prev));
  };

  const flipCamera = () => {
    setActiveCall(prev =>
      prev
        ? {
            ...prev,
            facingMode: prev.facingMode === 'user' ? 'environment' : 'user',
          }
        : prev
    );
  };

  const switchCallType = (newType: CallType) => {
    setActiveCall(prev => {
      if (!prev || prev.type === newType) return prev;
      return {
        ...prev,
        type: newType,
        isVideoOff: newType === 'audio',
      };
    });
    showToast(
      newType === 'video'
        ? 'Switched to Video Call'
        : 'Switched to Audio-Only Call'
    );
  };

  // Block & Report
  const blockUser = (targetUserId: string) => {
    const targetUser = users.find(u => u.id === targetUserId);
    const alreadyBlocked = blocks.some(
      b => b.blocker_id === currentUserId && b.blocked_id === targetUserId
    );
    if (!alreadyBlocked) {
      const newBlock: Block = {
        id: 'blk_' + Date.now().toString(36),
        blocker_id: currentUserId,
        blocked_id: targetUserId,
        created_at: new Date().toISOString(),
      };
      setBlocks(prev => [newBlock, ...prev]);
    }

    // End any active, held, or incoming calls with the blocked user
    if (activeCall?.partner.id === targetUserId) {
      stopRingtone();
      setActiveCall(null);
      setIsCallMinimized(false);
    }
    if (heldCall?.partner.id === targetUserId) {
      setHeldCall(null);
    }
    if (incomingCallNotification?.caller.id === targetUserId) {
      stopRingtone();
      stopCallWaitingBeeps();
      setIncomingCallNotification(null);
    }

    // Close active chats and decline requests between currentUser and blocked user
    setChats(prev =>
      prev.filter(
        c =>
          !(
            (c.user_a_id === currentUserId && c.user_b_id === targetUserId) ||
            (c.user_b_id === currentUserId && c.user_a_id === targetUserId)
          )
      )
    );
    setChatRequests(prev =>
      prev.map(r =>
        (r.sender_id === currentUserId && r.recipient_id === targetUserId) ||
        (r.recipient_id === currentUserId && r.sender_id === targetUserId)
          ? { ...r, status: 'declined' }
          : r
      )
    );

    if (selectedProfileId === targetUserId) setSelectedProfileId(null);
    if (selectedChatId) {
      const chat = chats.find(c => c.id === selectedChatId);
      if (chat && (chat.user_a_id === targetUserId || chat.user_b_id === targetUserId)) {
        setSelectedChatId(null);
        setActiveScreen('browse');
      }
    }

    showToast(`${targetUser?.name || 'User'} has been permanently blocked.`);
  };

  const unblockUser = (targetUserId: string) => {
    setBlocks(prev =>
      prev.filter(b => !(b.blocker_id === currentUserId && b.blocked_id === targetUserId))
    );
    showToast('User has been unblocked.');
  };

  const reportUser = (
    targetUserId: string,
    reason: string,
    evidenceMessageIds: string[],
    details?: string
  ) => {
    const newReport: Report = {
      id: 'rep_' + Date.now().toString(36),
      reporter_id: currentUserId,
      reported_user_id: targetUserId,
      reason,
      evidence_message_ids: evidenceMessageIds,
      status: 'pending',
      created_at: 'Just now',
      details,
    };
    setReports(prev => [newReport, ...prev]);
    showToast('Report submitted confidentially to Safety Moderation Desk.');
  };

  // --- Admin Moderation Actions ---
  const approveVerification = (submissionId: string) => {
    const sub = livenessSubmissions.find(s => s.id === submissionId);
    if (!sub) return;

    setLivenessSubmissions(prev =>
      prev.map(s => (s.id === submissionId ? { ...s, status: 'approved' } : s))
    );

    setUsers(prev =>
      prev.map(u =>
        u.id === sub.user_id
          ? { ...u, is_verified: true, verification_status: 'verified' }
          : u
      )
    );

    addAuditLog(
      'approve_verification',
      sub.user_id,
      sub.user_name,
      'Manual verification approved by safety desk operator.'
    );
    showToast(`Verification approved for ${sub.user_name}. Profile published.`);
  };

  const rejectVerification = (submissionId: string, reason?: string) => {
    const sub = livenessSubmissions.find(s => s.id === submissionId);
    if (!sub) return;

    setLivenessSubmissions(prev =>
      prev.map(s => (s.id === submissionId ? { ...s, status: 'rejected' } : s))
    );

    setUsers(prev =>
      prev.map(u =>
        u.id === sub.user_id
          ? { ...u, is_verified: false, verification_status: 'rejected' }
          : u
      )
    );

    addAuditLog(
      'reject_verification',
      sub.user_id,
      sub.user_name,
      reason || 'Failed manual biometric face-match audit.'
    );
    showToast(`Verification rejected for ${sub.user_name}. User notified to retake video.`);
  };

  const approvePhoto = (recordId: string) => {
    const rec = photoModerations.find(r => r.id === recordId);
    if (!rec) return;

    setPhotoModerations(prev =>
      prev.map(r => (r.id === recordId ? { ...r, status: 'approved' } : r))
    );

    // Update profile photo status and publish approved photo to profile gallery
    setProfiles(prev => {
      const p = prev[rec.user_id];
      if (!p) return prev;
      const nextPhotos = p.photos.includes(rec.photo_url)
        ? p.photos
        : [...p.photos, rec.photo_url].slice(0, 6);
      return {
        ...prev,
        [rec.user_id]: {
          ...p,
          photos: nextPhotos,
          photo_moderations: {
            ...(p.photo_moderations || {}),
            [rec.photo_url]: 'approved',
          },
        },
      };
    });

    addAuditLog(
      'approve_photo',
      rec.user_id,
      rec.user_name,
      'Cleared borderline photo for public profile display.'
    );
    showToast('Photo approved and cleared for public display.');
  };

  const rejectPhoto = (recordId: string, reason?: string) => {
    const rec = photoModerations.find(r => r.id === recordId);
    if (!rec) return;

    setPhotoModerations(prev =>
      prev.map(r => (r.id === recordId ? { ...r, status: 'rejected', reason } : r))
    );

    // Strip photo from profile
    setProfiles(prev => {
      const p = prev[rec.user_id];
      if (!p) return prev;
      return {
        ...prev,
        [rec.user_id]: {
          ...p,
          photos: p.photos.filter(url => url !== rec.photo_url),
          photo_moderations: {
            ...(p.photo_moderations || {}),
            [rec.photo_url]: 'rejected',
          },
        },
      };
    });

    addAuditLog(
      'reject_photo',
      rec.user_id,
      rec.user_name,
      reason || 'Photo removed due to community standards violation.'
    );
    showToast('Photo rejected and purged from member profile.');
  };

  const warnUser = (userId: string, reason: string) => {
    const target = users.find(u => u.id === userId);
    setUsers(prev =>
      prev.map(u => (u.id === userId ? { ...u, account_status: 'warned' } : u))
    );
    addAuditLog('warn_user', userId, target?.name || 'User', reason);
    showToast(`Official warning issued to ${target?.name}.`);
  };

  const suspendUser = (userId: string, days: number, reason: string) => {
    const target = users.find(u => u.id === userId);
    const until = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    setUsers(prev =>
      prev.map(u =>
        u.id === userId
          ? {
              ...u,
              account_status: 'suspended',
              suspension_reason: reason,
              suspended_until: until,
            }
          : u
      )
    );

    if (activeCall?.partner.id === userId) {
      stopRingtone();
      setActiveCall(null);
      setIsCallMinimized(false);
    }
    if (heldCall?.partner.id === userId) setHeldCall(null);
    if (incomingCallNotification?.caller.id === userId) {
      stopRingtone();
      stopCallWaitingBeeps();
      setIncomingCallNotification(null);
    }

    addAuditLog(
      'suspend_user',
      userId,
      target?.name || 'User',
      `Suspended for ${days} days: ${reason}`
    );
    showToast(`${target?.name} suspended for ${days} days.`);
  };

  const banUser = (userId: string, reason: string) => {
    const target = users.find(u => u.id === userId);
    setUsers(prev =>
      prev.map(u =>
        u.id === userId
          ? {
              ...u,
              account_status: 'banned',
              suspension_reason: reason,
              is_verified: false,
            }
          : u
      )
    );

    if (activeCall?.partner.id === userId) {
      stopRingtone();
      setActiveCall(null);
      setIsCallMinimized(false);
    }
    if (heldCall?.partner.id === userId) setHeldCall(null);
    if (incomingCallNotification?.caller.id === userId) {
      stopRingtone();
      stopCallWaitingBeeps();
      setIncomingCallNotification(null);
    }

    addAuditLog('ban_user', userId, target?.name || 'User', reason);
    showToast(`${target?.name} has been permanently banned.`);
  };

  const restoreUser = (userId: string) => {
    const target = users.find(u => u.id === userId);
    setUsers(prev =>
      prev.map(u =>
        u.id === userId
          ? {
              ...u,
              account_status: 'active',
              suspension_reason: undefined,
              suspended_until: undefined,
            }
          : u
      )
    );
    addAuditLog('restore_user', userId, target?.name || 'User', 'Account restored after review.');
    showToast(`${target?.name}'s account restored to good standing.`);
  };

  const resolveReport = (reportId: string, actionNotes: string) => {
    const rep = reports.find(r => r.id === reportId);
    setReports(prev =>
      prev.map(r =>
        r.id === reportId ? { ...r, status: 'resolved', action_taken: actionNotes } : r
      )
    );
    if (rep) {
      const targetUser = users.find(u => u.id === rep.reported_user_id);
      addAuditLog(
        'resolve_report',
        rep.reported_user_id,
        targetUser?.name || rep.reported_user_id,
        `Resolved report #${reportId}: ${actionNotes}`
      );
    }
    showToast('Report marked as resolved.');
  };

  const dismissReport = (reportId: string, notes?: string) => {
    const rep = reports.find(r => r.id === reportId);
    setReports(prev =>
      prev.map(r =>
        r.id === reportId
          ? { ...r, status: 'dismissed', action_taken: notes || 'Dismissed — Insufficient evidence.' }
          : r
      )
    );
    if (rep) {
      const targetUser = users.find(u => u.id === rep.reported_user_id);
      addAuditLog(
        'dismiss_report',
        rep.reported_user_id,
        targetUser?.name || rep.reported_user_id,
        notes || 'Report dismissed after safety desk review.'
      );
    }
    showToast('Report dismissed.');
  };

  const resetAllData = () => {
    stopRingtone();
    stopCallWaitingBeeps();
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch (e) {
      console.error('Storage reset error:', e);
    }
    setActiveCall(null);
    setHeldCall(null);
    setIncomingCallNotification(null);
    setIsCallMinimized(false);
    setTypingUsers({});
    setSelectedProfileId(null);
    setSelectedChatId(null);
    setUsers(INITIAL_USERS);
    setProfiles(INITIAL_PROFILES);
    setChatRequests(INITIAL_CHAT_REQUESTS);
    setChats(INITIAL_CHATS);
    setMessages(INITIAL_MESSAGES);
    setReports(INITIAL_REPORTS);
    setBlocks(INITIAL_BLOCKS);
    setLivenessSubmissions(INITIAL_LIVENESS_SUBMISSIONS);
    setPhotoModerations(INITIAL_PHOTO_MODERATIONS);
    setAuditLog(INITIAL_AUDIT_LOG);
    setSavedProfilesMap({});
    setEmergencyContactsMap({
      user_elena: { name: 'Maya Lin', phoneOrEmail: '+1 (555) 812-4099' },
      user_alex: { name: 'Sam Rivera', phoneOrEmail: '+1 (555) 603-2218' },
    });
    setAuthCredentials({});
    setCurrentUserId('user_elena');
    setIsAuthenticated(false);
    setActiveScreen('auth');
    showToast('All records reset to factory demo state.');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        profiles,
        chatRequests,
        chats,
        messages,
        reports,
        blocks,
        livenessSubmissions,
        photoModerations,
        auditLog,
        activeScreen,
        selectedProfileId,
        selectedChatId,
        activeToast,
        lastGeneratedCode,
        isAuthenticated,
        setActiveScreen,
        setSelectedProfileId,
        setSelectedChatId,
        showToast,
        switchUser,
        sendVerificationCode,
        verifyCode,
        checkAgeEligibility,
        signInWithPhone,
        signOut,
        registerUser,
        submitLivenessVerification,
        processPhotoModeration,
        getRateLimitStatus,
        resetRateLimit,
        updateProfile,
        getSanitizedFeed,
        getSanitizedClientProfile,
        sendChatRequest,
        respondToChatRequest,
        sendMessage,
        toggleMessageReaction,
        respondToPlan,
        unmatchChat,
        getUnreadCount,
        totalUnreadMessagesCount,
        markMessagesAsRead,
        simulateRecipientRead,
        typingUsers,
        setTyping,
        simulatePartnerTyping,
        isUserTyping,
        savedProfileIds,
        toggleSaveProfile,
        isProfileSaved,
        emergencyContact,
        updateEmergencyContact,
        blockUser,
        unblockUser,
        reportUser,
        approveVerification,
        rejectVerification,
        approvePhoto,
        rejectPhoto,
        warnUser,
        suspendUser,
        banUser,
        restoreUser,
        resolveReport,
        dismissReport,
        activeCall,
        heldCall,
        incomingCallNotification,
        isCallMinimized,
        setIsCallMinimized,
        startCall,
        answerCall,
        endCall,
        triggerIncomingCall,
        dismissIncomingCall,
        acceptIncomingCall,
        swapHeldCall,
        endHeldCall,
        toggleCallMute,
        toggleCallVideo,
        toggleCallSpeaker,
        toggleCallBlur,
        flipCamera,
        switchCallType,
        canCallUser,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
