export type Gender = 'woman' | 'man' | 'non-binary';

export type VerificationStatus = 'verified' | 'pending_review' | 'rejected' | 'unverified';
export type AccountStatus = 'active' | 'warned' | 'suspended' | 'banned';

export interface LivenessFrame {
  angle: 'neutral' | 'turn_left' | 'turn_right' | 'smile';
  frame_url: string;
  timestamp: string;
}

export interface LivenessSubmission {
  id: string;
  user_id: string;
  user_name: string;
  primary_photo_url: string;
  frames: LivenessFrame[];
  anti_spoof_score: number; // 0 - 100
  face_match_score: number; // 0 - 100
  status: 'pending' | 'approved' | 'rejected';
  submitted_at: string;
  mismatch_reason?: string;
}

export interface PhotoModerationRecord {
  id: string;
  user_id: string;
  user_name: string;
  photo_url: string;
  status: 'approved' | 'flagged_borderline' | 'rejected';
  category_scores: {
    explicit_nudity: number;
    suggestive_borderline: number;
    violence_hate: number;
    spam_fake: number;
  };
  moderated_at: string;
  reason?: string;
  reviewed_by?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  admin_name: string;
  target_user_id: string;
  target_user_name: string;
  action_type:
    | 'approve_verification'
    | 'reject_verification'
    | 'approve_photo'
    | 'reject_photo'
    | 'warn_user'
    | 'suspend_user'
    | 'ban_user'
    | 'restore_user'
    | 'resolve_report'
    | 'dismiss_report';
  reason: string;
  notes?: string;
}

export interface User {
  id: string;
  name: string;
  dob: string; // YYYY-MM-DD
  gender: Gender;
  email_or_phone: string;
  is_verified: boolean;
  verification_status: VerificationStatus;
  account_status: AccountStatus;
  suspension_reason?: string;
  suspended_until?: string;
  verification_selfie_url: string;
  created_at: string;
  last_active_at: string;
  // Rate limiting for male accounts:
  daily_requests_count?: number;
  daily_requests_limit?: number;
  last_request_sent_at?: string;
}

export interface Profile {
  user_id: string;
  photos: string[]; // max 6
  photo_moderations?: Record<string, 'approved' | 'flagged_borderline' | 'rejected'>;
  bio: string;
  prompts: Record<string, string>;
  interests: string[];
  location: {
    lat: number;
    lng: number;
    neighborhood?: string;
  };
  visibility_radius_km: number;
  is_browsable: boolean; // true for women, false for men
  occupation?: string;
  relationship_intention?: string;
  require_chat_approval?: boolean;
  hide_distance?: boolean;
  incognito_mode?: boolean;
}

/**
 * Sanitized profile sent to client/feed:
 * NEVER contains raw exact lat/lng coordinates to safeguard physical location privacy!
 */
export interface ClientProfileView {
  user: User;
  profile: Omit<Profile, 'location'> & {
    location: {
      neighborhood?: string;
    };
  };
  distance_km: number; // Computed via Haversine distance
  display_distance: string; // "0.8 km away", "2 km away"
  shared_interests: string[];
  shared_interests_count: number;
  freshness_rank_score: number;
}

export interface ChatRequest {
  id: string;
  sender_id: string;
  recipient_id: string;
  opening_message: string;
  prompt_context?: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  body: string;
  sent_at: string;
  read_at: string | null;
  image_url?: string;
  audio_note?: {
    url?: string;
    durationSeconds: number;
  };
  reactions?: Record<string, string[]>;
  proposed_plan?: {
    venue?: string;
    title?: string;
    neighborhood: string;
    time?: string;
    date_time?: string;
    status?: string;
    image_url?: string;
  };
  call_event?: {
    type: 'audio' | 'video';
    status: 'completed' | 'missed' | 'declined';
    durationSeconds?: number;
  };
}

export interface EmergencyContact {
  name: string;
  phoneOrEmail: string;
}

export type CallType = 'audio' | 'video';
export type CallStatus = 'idle' | 'outgoing_ringing' | 'incoming_ringing' | 'connected' | 'ended';

export interface ActiveCallState {
  callId: string;
  chatId: string;
  partner: User;
  type: CallType;
  status: CallStatus;
  startedAt?: number;
  durationSeconds: number;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeakerOn: boolean;
  isBlurBackground: boolean;
  facingMode: 'user' | 'environment';
  isOnHold?: boolean;
}

export interface IncomingCallNotificationData {
  callId: string;
  caller: User;
  type: CallType;
  chatId?: string;
  receivedAt: number;
}

export interface Chat {
  id: string;
  user_a_id: string;
  user_b_id: string;
  created_at: string;
  is_active: boolean;
  prompt_context?: string;
}

export interface TypingStatus {
  chatId: string;
  userId: string;
  isTyping: boolean;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  evidence_message_ids: string[];
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  created_at: string;
  details?: string;
  action_taken?: string;
}

export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export type ActiveScreen =
  | 'manifesto'
  | 'auth'
  | 'browse'
  | 'requests'
  | 'safety'
  | 'settings'
  | 'profile_edit'
  | 'chat_view'
  | 'admin_moderation';
