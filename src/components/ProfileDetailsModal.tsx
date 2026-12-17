import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  MoreVertical,
  BadgeCheck,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Send,
  Lock,
  X,
  RefreshCw,
  Phone,
  Video,
  Bookmark,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { ReportModal } from './ReportModal';

export const ProfileDetailsModal: React.FC = () => {
  const {
    selectedProfileId,
    setSelectedProfileId,
    users,
    profiles,
    chats,
    chatRequests,
    currentUser,
    sendChatRequest,
    respondToChatRequest,
    startCall,
    canCallUser,
    toggleSaveProfile,
    isProfileSaved,
    getSanitizedClientProfile,
    getRateLimitStatus,
    resetRateLimit,
    setSelectedChatId,
    setActiveScreen,
    showToast,
  } = useApp();

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [showOptions, setShowOptions] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showRequestComposer, setShowRequestComposer] = useState(false);
  const [introNote, setIntroNote] = useState('');

  // Reset carousel index & popovers whenever a different profile is opened
  useEffect(() => {
    setActivePhotoIdx(0);
    setShowOptions(false);
    setShowRequestComposer(false);
  }, [selectedProfileId]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!selectedProfileId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showRequestComposer) {
          setShowRequestComposer(false);
        } else if (!showReportModal) {
          setSelectedProfileId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedProfileId, showRequestComposer, showReportModal, setSelectedProfileId]);

  if (!selectedProfileId) return null;

  // Retrieve sanitized client profile: NEVER includes raw lat/lng coordinates
  const sanitizedClient = getSanitizedClientProfile(selectedProfileId);
  const targetUser = users.find(u => u.id === selectedProfileId);
  const targetProfile = profiles[selectedProfileId];

  if (!sanitizedClient || !targetUser || !targetProfile) return null;

  const isOwnProfile = targetUser.id === currentUser.id;
  const photos = targetProfile.photos?.length
    ? targetProfile.photos
    : [targetUser.verification_selfie_url];
  const safePhotoIdx = Math.min(activePhotoIdx, photos.length - 1);

  // Check if an active DM chat / pending request / accepted connection exists with this user
  const existingChat = chats.find(
    c =>
      c.is_active &&
      ((c.user_a_id === currentUser.id && c.user_b_id === targetUser.id) ||
        (c.user_b_id === currentUser.id && c.user_a_id === targetUser.id))
  );
  const outgoingPendingReq = chatRequests.find(
    r =>
      r.sender_id === currentUser.id &&
      r.recipient_id === targetUser.id &&
      r.status === 'pending'
  );
  const incomingPendingReq = chatRequests.find(
    r =>
      r.sender_id === targetUser.id &&
      r.recipient_id === currentUser.id &&
      r.status === 'pending'
  );
  const isAcceptedConnection = canCallUser(targetUser.id);
  const saved = isProfileSaved(targetUser.id);

  // Rate limit status for male accounts
  const isMaleUser = currentUser.gender === 'man';
  const rateStatus = getRateLimitStatus(currentUser.id);

  const handleNextPhoto = () => {
    setActivePhotoIdx((safePhotoIdx + 1) % photos.length);
  };

  const handlePrevPhoto = () => {
    setActivePhotoIdx((safePhotoIdx - 1 + photos.length) % photos.length);
  };

  const handleStartCall = (type: 'audio' | 'video') => {
    if (isOwnProfile) {
      showToast('This is your own profile preview.');
      return;
    }
    setSelectedProfileId(null);
    startCall(targetUser, type, existingChat?.id);
  };

  const handleOpenComposer = () => {
    if (existingChat) {
      setSelectedProfileId(null);
      setSelectedChatId(existingChat.id);
      setActiveScreen('chat_view');
      return;
    }

    if (incomingPendingReq) {
      setSelectedProfileId(null);
      respondToChatRequest(incomingPendingReq.id, 'accepted');
      return;
    }

    if (outgoingPendingReq) {
      setSelectedProfileId(null);
      setActiveScreen('requests');
      return;
    }

    if (!currentUser.is_verified || currentUser.verification_status !== 'verified') {
      showToast(
        'Identity Verification Required: You must pass 3D selfie-liveness verification before sending chat requests.'
      );
      setActiveScreen('auth');
      return;
    }

    setIntroNote(`Hi ${targetUser.name.split(' ')[0]}, `);
    setShowRequestComposer(true);
  };

  const handleSendRequest = () => {
    const recipientRequiresApproval = targetProfile.require_chat_approval !== false;
    const res = sendChatRequest(targetUser.id, introNote);
    if (res.success) {
      setShowRequestComposer(false);
      setIntroNote('');
      setSelectedProfileId(null);
      if (recipientRequiresApproval) {
        setActiveScreen('requests');
      }
    } else {
      showToast(res.error || 'Failed to send request');
    }
  };

  const locationDisplay =
    sanitizedClient.profile.location.neighborhood || 'New York, NY';

  return (
    <div className="fixed inset-0 z-50 bg-[#f9f9ff] overflow-y-auto pb-28 md:pb-12">
      {/* Top Floating App Bar */}
      <div className="fixed top-0 inset-x-0 z-30 pt-safe bg-[#f9f9ff]/95 backdrop-blur-md border-b border-[#dee2f0]/80">
        <div className="max-w-4xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedProfileId(null)}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full hover:bg-[#e4e8f6] text-[#171c25] transition-colors"
            aria-label="Close profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <span className="text-sm font-bold text-[#171c25] truncate">
            {targetUser.name}
          </span>

          <div className="flex items-center gap-1">
            {!isOwnProfile && (
              <button
                type="button"
                onClick={() => toggleSaveProfile(targetUser.id)}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                  saved
                    ? 'text-[#b81029] bg-[#ffdad8]/50'
                    : 'text-[#5b403f] hover:bg-[#e4e8f6]'
                }`}
                aria-label={saved ? 'Remove bookmark' : 'Save profile'}
                title={saved ? 'Saved' : 'Save profile'}
              >
                <Bookmark className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
              </button>
            )}

            <div className="relative">
              {!isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowOptions(prev => !prev)}
                    className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full hover:bg-[#e4e8f6] text-[#5b403f] transition-colors"
                    aria-label="More options"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                  {showOptions && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setShowOptions(false)}
                        aria-hidden="true"
                      />
                      <div className="absolute right-0 mt-1 w-48 bg-white rounded-2xl p-1.5 shadow-xl border border-[#dee2f0] z-40 text-xs font-semibold space-y-0.5">
                        {isAcceptedConnection && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setShowOptions(false);
                                handleStartCall('video');
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2.5 text-[#b81029] hover:bg-[#ffdad8]/40 rounded-xl transition-colors"
                            >
                              <Video className="w-4 h-4" />
                              <span>Video Call</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowOptions(false);
                                handleStartCall('audio');
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2.5 text-[#171c25] hover:bg-[#f0f3ff] rounded-xl transition-colors"
                            >
                              <Phone className="w-4 h-4 text-[#008379]" />
                              <span>Audio Call</span>
                            </button>
                            <div className="h-px bg-[#dee2f0] my-1" />
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setShowOptions(false);
                            setShowReportModal(true);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2.5 text-[#ba1a1a] hover:bg-[#ffdad6]/40 rounded-xl"
                        >
                          <ShieldAlert className="w-4 h-4" />
                          <span>Report or Block</span>
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProfileId(null);
                    setActiveScreen('profile_edit');
                  }}
                  className="min-h-[44px] text-xs font-bold text-[#b81029] px-3 hover:underline"
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Split Content on Desktop, Vertical Stack on Mobile */}
      <div className="max-w-4xl mx-auto pt-20 px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-7 items-start">
        {/* Left: Photo Viewport Carousel */}
        <div className="md:col-span-6">
          <div className="relative aspect-[3/4] w-full rounded-3xl overflow-hidden bg-[#2b303b] shadow-sm">
            <img
              src={photos[safePhotoIdx]}
              alt={targetUser.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20 pointer-events-none" />

            {/* Photo Counter */}
            {photos.length > 1 && (
              <div className="absolute top-3 left-3 z-10 text-white/95 text-xs font-semibold bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-full tabular-nums">
                {safePhotoIdx + 1} / {photos.length}
              </div>
            )}

            {/* Navigation Arrows */}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevPhoto}
                  aria-label="Previous photo"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/40 text-white flex items-center justify-center backdrop-blur-xs hover:bg-black/60 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextPhoto}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/40 text-white flex items-center justify-center backdrop-blur-xs hover:bg-black/60 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Photo Dots */}
            {photos.length > 1 && (
              <div className="absolute bottom-3.5 inset-x-0 flex justify-center gap-1.5 z-10">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActivePhotoIdx(i)}
                    aria-label={`View photo ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      safePhotoIdx === i ? 'w-6 bg-white' : 'w-2 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Simple Profile Details + Actions */}
        <div className="md:col-span-6 space-y-4">
          {/* Simple Profile Card: Name, Location, Bio */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="text-2xl font-extrabold text-[#171c25] tracking-tight truncate">
                    {targetUser.name}
                  </h1>
                  {targetUser.is_verified && (
                    <span className="text-[#008379] shrink-0" title="Verified member">
                      <BadgeCheck className="w-5 h-5 stroke-[2.5]" />
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium text-[#00685f] whitespace-nowrap shrink-0">
                  {targetUser.last_active_at}
                </span>
              </div>

              {/* Location */}
              <div className="flex items-center gap-1.5 text-xs text-[#5b403f]">
                <MapPin className="w-3.5 h-3.5 text-[#b81029] shrink-0" />
                <span>{locationDisplay}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{sanitizedClient.display_distance}</span>
              </div>
            </div>

            {/* Bio */}
            {targetProfile.bio && (
              <p className="text-sm text-[#171c25] leading-relaxed pt-3 border-t border-[#dee2f0]/70">
                {targetProfile.bio}
              </p>
            )}

            <p className="text-xs text-[#5b403f]">
              {isAcceptedConnection
                ? `Discuss interests or plans with ${targetUser.name.split(' ')[0]} in DM or on a call.`
                : `Send a DM request to connect. Audio & video calls unlock once accepted.`}
            </p>
          </div>

          {/* Desktop Primary CTA (mirrors sticky mobile CTA cleanly) */}
          {!isOwnProfile && (
            <div className="hidden md:block space-y-2">
              {!existingChat && !incomingPendingReq && !outgoingPendingReq && isMaleUser && (
                <div className="flex items-center justify-between text-xs px-1 text-[#5b403f]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#171c25] tabular-nums">
                    <Lock className="w-3.5 h-3.5 text-[#b81029]" />
                    Daily Chat Requests: {rateStatus.remaining} of {rateStatus.limit} left
                  </span>
                  <span>Resets in {rateStatus.resetsIn}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenComposer}
                disabled={
                  !existingChat &&
                  !incomingPendingReq &&
                  !outgoingPendingReq &&
                  isMaleUser &&
                  rateStatus.isCapped
                }
                className={`w-full h-12 font-bold text-sm rounded-full shadow-md flex items-center justify-center gap-2 transition-all ${
                  !existingChat &&
                  !incomingPendingReq &&
                  !outgoingPendingReq &&
                  isMaleUser &&
                  rateStatus.isCapped
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : incomingPendingReq
                    ? 'bg-[#008379] hover:bg-[#00685f] text-white active:scale-[0.98]'
                    : outgoingPendingReq
                    ? 'bg-[#eef7f6] hover:bg-[#ddf0ee] text-[#00685f] border border-[#008379]/30 shadow-none'
                    : 'bg-[#b81029] hover:bg-[#db303f] text-white active:scale-[0.98]'
                }`}
              >
                {existingChat ? (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>Open Chat with {targetUser.name.split(' ')[0]}</span>
                  </>
                ) : incomingPendingReq ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Accept {targetUser.name.split(' ')[0]}&apos;s Chat Request</span>
                  </>
                ) : outgoingPendingReq ? (
                  <>
                    <Clock className="w-4 h-4" />
                    <span>Chat Request Sent (Pending)</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>
                      {isMaleUser && rateStatus.isCapped
                        ? 'Daily Limit Reached (5/5)'
                        : `Send Chat Request to ${targetUser.name.split(' ')[0]}`}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Direct Audio & Video Call Actions — reserved strictly for accepted connections */}
          {!isOwnProfile && isAcceptedConnection && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleStartCall('audio')}
                className="h-12 px-4 rounded-2xl bg-white hover:bg-[#eef7f6] border border-[#dee2f0] hover:border-[#008379]/40 text-[#171c25] font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <Phone className="w-4 h-4 text-[#008379]" />
                <span>Audio Call</span>
              </button>

              <button
                type="button"
                onClick={() => handleStartCall('video')}
                className="h-12 px-4 rounded-2xl bg-white hover:bg-[#fff0f1] border border-[#dee2f0] hover:border-[#b81029]/40 text-[#171c25] font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <Video className="w-4 h-4 text-[#b81029]" />
                <span>Video Call</span>
              </button>
            </div>
          )}

          {/* Locked Call Gate Notice for unaccepted profiles */}
          {!isOwnProfile && !isAcceptedConnection && (
            <div className="bg-white rounded-2xl p-4 border border-[#dee2f0] flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#f0f3ff] text-[#5b403f] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#171c25]">Calls Reserved for Accepted Matches</div>
                <p className="text-[11px] text-[#5b403f] leading-snug mt-0.5">
                  Audio and video calling unlocks automatically once {targetUser.name.split(' ')[0]} accepts your DM request.
                </p>
              </div>
            </div>
          )}

          {/* Verification & Privacy Note */}
          <div className="bg-[#f0f3ff] rounded-2xl p-4 flex items-start gap-3 border border-[#dee2f0]/70">
            <div className="w-8 h-8 rounded-full bg-[#008379] text-white flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#171c25]">Verified Member</div>
              <p className="text-[11px] text-[#5b403f] leading-relaxed">
                {targetUser.name.split(' ')[0]} passed selfie-liveness verification. Calls are encrypted and exact location coordinates stay private.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      {!isOwnProfile && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-[#f9f9ff]/95 backdrop-blur-xl border-t border-[#dee2f0]">
          <div className="max-w-md mx-auto p-3 space-y-1.5">
            {!existingChat && !incomingPendingReq && !outgoingPendingReq && isMaleUser && (
              <div className="flex items-center justify-between text-[11px] px-1 text-[#5b403f]">
                <span className="flex items-center gap-1 font-semibold text-[#171c25] tabular-nums">
                  <Lock className="w-3 h-3 text-[#b81029]" />
                  Daily Chat Requests: {rateStatus.remaining} of {rateStatus.limit} left
                </span>
                <span>Resets in {rateStatus.resetsIn}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenComposer}
              disabled={
                !existingChat &&
                !incomingPendingReq &&
                !outgoingPendingReq &&
                isMaleUser &&
                rateStatus.isCapped
              }
              className={`w-full h-12 font-bold text-sm rounded-full shadow-md flex items-center justify-center gap-2 transition-all ${
                !existingChat &&
                !incomingPendingReq &&
                !outgoingPendingReq &&
                isMaleUser &&
                rateStatus.isCapped
                  ? 'bg-gray-400 text-white cursor-not-allowed'
                  : incomingPendingReq
                  ? 'bg-[#008379] hover:bg-[#00685f] text-white active:scale-[0.98]'
                  : outgoingPendingReq
                  ? 'bg-[#eef7f6] hover:bg-[#ddf0ee] text-[#00685f] border border-[#008379]/30 shadow-none'
                  : 'bg-[#b81029] hover:bg-[#db303f] text-white active:scale-[0.98]'
              }`}
            >
              {existingChat ? (
                <>
                  <MessageCircle className="w-4 h-4" />
                  <span>Open Chat with {targetUser.name.split(' ')[0]}</span>
                </>
              ) : incomingPendingReq ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Accept {targetUser.name.split(' ')[0]}&apos;s Chat Request</span>
                </>
              ) : outgoingPendingReq ? (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Chat Request Sent (Pending)</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {isMaleUser && rateStatus.isCapped
                      ? 'Daily Limit Reached (5/5)'
                      : `Send Chat Request to ${targetUser.name.split(' ')[0]}`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Introduction Request Composer Drawer */}
      {showRequestComposer && (
        <div
          onClick={() => setShowRequestComposer(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in slide-in-from-bottom-5 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#171c25]">
                Message {targetUser.name.split(' ')[0]}
              </h3>
              <button
                type="button"
                onClick={() => setShowRequestComposer(false)}
                aria-label="Close composer"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-gray-100 text-[#5b403f]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isMaleUser && (
              <div
                className={`p-3 rounded-xl text-xs space-y-1 ${
                  rateStatus.isCapped
                    ? 'bg-[#ffdad6] text-[#ba1a1a]'
                    : 'bg-[#f0f3ff] text-[#171c25] border border-[#dee2f0]'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Daily Introduction Quota
                  </span>
                  <span className="tabular-nums">
                    {rateStatus.remaining}/{rateStatus.limit} left
                  </span>
                </div>
                <p className="text-[11px] leading-tight text-[#5b403f]">
                  Limited to 5 introductions per 24 hours to keep conversations thoughtful.
                </p>

                {rateStatus.isCapped && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => resetRateLimit(currentUser.id)}
                      className="text-[11px] font-bold text-[#b81029] hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Reset Daily Limit
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#5b403f]">Your opening DM</label>
              <textarea
                rows={4}
                maxLength={300}
                value={introNote}
                onChange={e => setIntroNote(e.target.value)}
                placeholder={`Say hi to ${targetUser.name.split(' ')[0]} and ask what they're into...`}
                className="w-full bg-[#f0f3ff] rounded-2xl p-3 text-sm text-[#171c25] resize-none focus:outline-none focus:ring-2 focus:ring-[#b81029]/30"
              />
              <div className="flex justify-between text-[11px] text-[#5b403f]">
                <span>Delivered to their requests inbox.</span>
                <span className="tabular-nums">{introNote.length}/300</span>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-[#e9eefc] p-2.5 rounded-xl text-xs text-[#5b403f]">
              <Lock className="w-3.5 h-3.5 text-[#00685f] shrink-0" />
              <span>
                Full DM and calls unlock once {targetUser.name.split(' ')[0]} accepts your note.
              </span>
            </div>

            <button
              type="button"
              onClick={handleSendRequest}
              disabled={isMaleUser && rateStatus.isCapped}
              className={`w-full h-12 text-white font-bold text-sm rounded-full shadow-md flex items-center justify-center gap-2 transition-all ${
                isMaleUser && rateStatus.isCapped
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-[#b81029] hover:bg-[#db303f] active:scale-[0.98]'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>{isMaleUser && rateStatus.isCapped ? 'Daily Limit Reached' : 'Send Chat Request'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <ReportModal
          targetUser={targetUser}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
};
