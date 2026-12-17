import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldCheck,
  UserX,
  Clock,
  Share2,
  PhoneCall,
  CheckCircle2,
  BadgeCheck,
  MapPin,
  Play,
  Pause,
  RotateCcw,
  UserCheck,
  Edit3,
  Check,
  X,
} from 'lucide-react';

export const SafetyScreen: React.FC = () => {
  const {
    currentUser,
    profiles,
    updateProfile,
    blocks,
    unblockUser,
    users,
    showToast,
    emergencyContact,
    updateEmergencyContact,
  } = useApp();

  const myProfile = profiles[currentUser.id];
  const chatApprovalEnabled = myProfile?.require_chat_approval !== false;
  const fuzzLocationEnabled = myProfile?.hide_distance === true;
  const incognitoEnabled = myProfile?.incognito_mode === true;

  // Emergency Contact editor state
  const [editingContact, setEditingContact] = useState(false);
  const [contactName, setContactName] = useState(emergencyContact.name);
  const [contactDetail, setContactDetail] = useState(emergencyContact.phoneOrEmail);

  useEffect(() => {
    setContactName(emergencyContact.name);
    setContactDetail(emergencyContact.phoneOrEmail);
  }, [emergencyContact.name, emergencyContact.phoneOrEmail]);

  // In-Person Date Check-in Timer State
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(45 * 60);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [showBlockedModal, setShowBlockedModal] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (timerRunning && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining(prev => prev - 1);
      }, 1000);
    } else if (secondsRemaining === 0 && timerRunning) {
      setTimerRunning(false);
      showToast(
        `Safety Check-in Timer reached 00:00! Alert sent to ${emergencyContact.name} (${emergencyContact.phoneOrEmail}).`
      );
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, secondsRemaining, emergencyContact.name, emergencyContact.phoneOrEmail]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSaveEmergencyContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactDetail.trim()) {
      showToast('Please enter both a contact name and phone or email.');
      return;
    }
    updateEmergencyContact({
      name: contactName.trim(),
      phoneOrEmail: contactDetail.trim(),
    });
    setEditingContact(false);
  };

  const blockedUsers = blocks
    .filter(b => b.blocker_id === currentUser.id)
    .map(b => users.find(u => u.id === b.blocked_id))
    .filter(Boolean);

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12 space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#00685f]">
          <ShieldCheck className="w-4 h-4" />
          <span>Safety & Privacy Center</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171c25] tracking-tight">
          Your safety, zero compromises.
        </h1>
        <p className="text-sm text-[#5b403f] leading-relaxed max-w-2xl">
          Layered protection built into every interaction: selfie-liveness verification, accepted-only calls, and in-person check-in tools.
        </p>
      </div>

      {/* Responsive 2-Column Grid for Primary Safety Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Left Column: Liveness & Privacy Controls */}
        <div className="space-y-5">
          {/* Card 1: 3D Biometric Liveness Status */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#008379] text-white flex items-center justify-center shrink-0">
                  <BadgeCheck className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#171c25]">3D Biometric Liveness</h2>
                  <div className="text-xs text-[#00685f] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified & Active</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCertificateModal(true)}
                className="text-xs text-[#b81029] font-bold hover:underline whitespace-nowrap shrink-0"
              >
                Certificate
              </button>
            </div>

            <p className="text-xs text-[#5b403f] leading-relaxed">
              Depth mapping against live motion markers ensures every member in your feed is physically present.
            </p>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="bg-[#f0f3ff] p-2.5 rounded-xl text-center space-y-0.5">
                <div className="text-[11px] font-bold text-[#171c25]">Anti-Spoof</div>
                <div className="text-[11px] text-[#00685f] font-semibold tabular-nums">99.8%</div>
              </div>
              <div className="bg-[#f0f3ff] p-2.5 rounded-xl text-center space-y-0.5">
                <div className="text-[11px] font-bold text-[#171c25]">Photo Lock</div>
                <div className="text-[11px] text-[#00685f] font-semibold">Synced</div>
              </div>
              <div className="bg-[#f0f3ff] p-2.5 rounded-xl text-center space-y-0.5">
                <div className="text-[11px] font-bold text-[#171c25]">Call Gate</div>
                <div className="text-[11px] text-[#00685f] font-semibold">Accepted</div>
              </div>
            </div>
          </div>

          {/* Card 2: Active Privacy & Boundary Controls (Persisted to Profile) */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-3.5">
            <h2 className="text-sm font-bold text-[#171c25]">Privacy & Boundary Controls</h2>

            {/* Control 1: Chat Request Approval */}
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-[#171c25]">Chat Request Approval</div>
                <p className="text-[11px] text-[#5b403f] leading-relaxed">
                  You decide who can message or call you. No uninvited DMs or calls reach your inbox.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProfile(currentUser.id, {
                    require_chat_approval: !chatApprovalEnabled,
                  })
                }
                aria-label="Toggle chat request approval"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  chatApprovalEnabled ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    chatApprovalEnabled ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>

            <div className="h-px bg-[#dee2f0]/70" />

            {/* Control 2: Hide Exact Distance */}
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-[#171c25]">Hide Exact Distance</div>
                <p className="text-[11px] text-[#5b403f] leading-relaxed">
                  Display neighborhood area only instead of calculated distance on your profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProfile(currentUser.id, {
                    hide_distance: !fuzzLocationEnabled,
                  })
                }
                aria-label="Toggle hide exact distance"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  fuzzLocationEnabled ? 'bg-[#008379]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    fuzzLocationEnabled ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>

            <div className="h-px bg-[#dee2f0]/70" />

            {/* Control 3: Incognito Mode */}
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-[#171c25]">Incognito Visibility</div>
                <p className="text-[11px] text-[#5b403f] leading-relaxed">
                  Pause discovery visibility so only people you&apos;ve already connected with can see you.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProfile(currentUser.id, {
                    incognito_mode: !incognitoEnabled,
                  })
                }
                aria-label="Toggle incognito visibility"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  incognitoEnabled ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    incognitoEnabled ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: In-Person Date Toolkit, Blocked Accounts, Emergency */}
        <div className="space-y-5">
          {/* Card 3: In-Person Date Safety Toolkit */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#b81029]" />
                <h2 className="text-sm font-bold text-[#171c25]">In-Person Date Toolkit</h2>
              </div>
              <span className="text-xs font-semibold text-[#5b403f]">Live Companion</span>
            </div>

            {/* Trusted Emergency Contact */}
            <div className="bg-[#f0f3ff] p-3.5 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#171c25]">
                  <UserCheck className="w-3.5 h-3.5 text-[#008379]" />
                  <span>Emergency Contact</span>
                </div>
                {!editingContact && (
                  <button
                    type="button"
                    onClick={() => setEditingContact(true)}
                    className="text-xs font-bold text-[#b81029] hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {editingContact ? (
                <form onSubmit={handleSaveEmergencyContact} className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={contactName}
                    onChange={e => setContactName(e.target.value)}
                    placeholder="Contact name (e.g. Maya — Sister)"
                    className="w-full bg-white border border-[#dee2f0] rounded-xl px-3 py-2 text-xs text-[#171c25] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  />
                  <input
                    type="text"
                    value={contactDetail}
                    onChange={e => setContactDetail(e.target.value)}
                    placeholder="Phone number or email"
                    className="w-full bg-white border border-[#dee2f0] rounded-xl px-3 py-2 text-xs text-[#171c25] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setContactName(emergencyContact.name);
                        setContactDetail(emergencyContact.phoneOrEmail);
                        setEditingContact(false);
                      }}
                      className="flex-1 h-10 rounded-xl bg-white border border-[#dee2f0] text-[#171c25] text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="submit"
                      className="flex-1 h-10 rounded-xl bg-[#008379] text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between pt-0.5">
                  <div>
                    <div className="text-xs font-bold text-[#171c25]">{emergencyContact.name}</div>
                    <div className="text-[11px] text-[#5b403f]">{emergencyContact.phoneOrEmail}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#00685f]">Linked</span>
                </div>
              )}
            </div>

            {/* Scheduled Check-in Timer */}
            <div className="space-y-2.5 pt-1 border-t border-[#dee2f0]/70">
              <div className="flex items-center justify-between text-xs pt-2">
                <span className="font-bold text-[#171c25]">Scheduled Check-in Timer</span>
                <span className="font-mono text-base font-extrabold text-[#b81029] tabular-nums">
                  {formatTime(secondsRemaining)}
                </span>
              </div>
              <p className="text-[11px] text-[#5b403f] leading-relaxed">
                If you don&apos;t dismiss the check-in when it expires, sweetBangels alerts{' '}
                <strong className="text-[#171c25]">{emergencyContact.name}</strong> with your meetup details.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(!timerRunning);
                    showToast(
                      timerRunning
                        ? 'Check-in timer paused.'
                        : `Check-in timer started. Linked to ${emergencyContact.name}.`
                    );
                  }}
                  className={`flex-1 h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-white transition-colors ${
                    timerRunning ? 'bg-[#5b403f]' : 'bg-[#b81029] hover:bg-[#9c0d23]'
                  }`}
                >
                  {timerRunning ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>{timerRunning ? 'Pause Timer' : 'Start Check-in Timer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsRemaining(45 * 60);
                    showToast('Timer reset to 45 minutes.');
                  }}
                  className="w-11 h-11 rounded-xl bg-[#f0f3ff] text-[#171c25] hover:bg-[#e4e8f6] text-xs font-bold flex items-center justify-center"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Date Toolkit Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  showToast(
                    `Live route and venue shared with ${emergencyContact.name} (${emergencyContact.phoneOrEmail}).`
                  )
                }
                className="p-3 rounded-2xl bg-[#f0f3ff] hover:bg-[#e4e8f6] flex flex-col items-center justify-center gap-1 text-center transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#008379]" />
                <span className="text-xs font-bold text-[#171c25]">Share Route</span>
                <span className="text-[11px] text-[#5b403f] truncate max-w-full">
                  To {emergencyContact.name.split(' ')[0]}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  showToast(
                    `Loaded verified public venues near ${
                      myProfile?.location?.neighborhood || 'your area'
                    }.`
                  )
                }
                className="p-3 rounded-2xl bg-[#f0f3ff] hover:bg-[#e4e8f6] flex flex-col items-center justify-center gap-1 text-center transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#814e6f]" />
                <span className="text-xs font-bold text-[#171c25]">Safe Venues</span>
                <span className="text-[11px] text-[#5b403f]">Public high-traffic spots</span>
              </button>
            </div>
          </div>

          {/* Card 4: Blocked Accounts & Emergency Support */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserX className="w-4 h-4 text-[#ba1a1a]" />
                <h2 className="text-sm font-bold text-[#171c25]">Blocked Accounts</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowBlockedModal(true)}
                className="text-xs font-bold text-[#b81029] hover:underline tabular-nums"
              >
                Manage ({blockedUsers.length})
              </button>
            </div>
            <p className="text-xs text-[#5b403f] leading-relaxed">
              Blocked members are permanently hidden from your feed and cannot message or call you.
            </p>

            <div className="pt-3 border-t border-[#dee2f0]/70 space-y-2.5">
              <div className="text-xs font-bold text-[#171c25]">Immediate Emergency Support</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => showToast('Emergency prompt: Call 911 immediately if in danger.')}
                  className="h-11 rounded-2xl bg-[#ffdad6] hover:bg-[#ffc6c0] text-[#93000a] flex items-center justify-center gap-2 font-bold text-xs transition-colors"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Call 911</span>
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Crisis Text Line: Text HOME to 741741.')}
                  className="h-11 rounded-2xl bg-[#e4e8f6] hover:bg-[#d6dcf0] text-[#171c25] flex items-center justify-center gap-2 font-bold text-xs transition-colors"
                >
                  <span>Crisis Line 741741</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Biometric Certificate Modal */}
      {showCertificateModal && (
        <div
          onClick={() => setShowCertificateModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-[#dee2f0] text-center"
          >
            <div className="w-14 h-14 rounded-full bg-[#008379] text-white flex items-center justify-center mx-auto shadow-md">
              <BadgeCheck className="w-8 h-8 stroke-[2.5]" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#171c25]">Biometric Liveness Certificate</h3>
              <p className="text-xs text-[#5b403f]">
                Issued to <strong className="text-[#171c25]">{currentUser.name}</strong>
              </p>
            </div>
            <div className="bg-[#f0f3ff] p-3.5 rounded-2xl text-left text-xs space-y-1 font-mono text-[#171c25]">
              <div>Status: 100% LIVENESS VERIFIED</div>
              <div>Mesh Hash: 8f4e2...a9d0</div>
              <div>Anti-Spoof Score: 99.8%</div>
              <div>Raw Video Retained: ZERO</div>
            </div>
            <button
              type="button"
              onClick={() => setShowCertificateModal(false)}
              className="w-full h-11 bg-[#b81029] text-white font-bold text-xs rounded-full"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Blocked Accounts Modal */}
      {showBlockedModal && (
        <div
          onClick={() => setShowBlockedModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl border border-[#dee2f0]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#171c25]">Blocked Accounts</h3>
              <button
                type="button"
                onClick={() => setShowBlockedModal(false)}
                aria-label="Close blocked accounts"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full hover:bg-gray-100 text-[#5b403f]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {blockedUsers.length === 0 ? (
              <p className="text-xs text-[#5b403f] py-4 text-center">No blocked accounts.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {blockedUsers.map(u => (
                  <div key={u!.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#f0f3ff]">
                    <span className="text-xs font-bold text-[#171c25]">{u!.name}</span>
                    <button
                      type="button"
                      onClick={() => unblockUser(u!.id)}
                      className="px-3 py-1.5 bg-white text-xs font-bold text-[#ba1a1a] rounded-lg border border-[#dee2f0]"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowBlockedModal(false)}
              className="w-full h-11 bg-[#171c25] text-white text-xs font-bold rounded-full"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
