import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  MapPin,
  SlidersHorizontal,
  BadgeCheck,
  ChevronDown,
  ArrowRight,
  Search,
  CheckCircle2,
  Phone,
  Video,
  Heart,
  Bookmark,
  X,
  Send,
  MessageCircle,
  Clock,
  Lock,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import { ClientProfileView, User } from '../types';

export const BrowseFeed: React.FC = () => {
  const {
    getSanitizedFeed,
    setSelectedProfileId,
    setSelectedChatId,
    setActiveScreen,
    currentUser,
    profiles,
    startCall,
    canCallUser,
    chats,
    chatRequests,
    sendChatRequest,
    respondToChatRequest,
    getRateLimitStatus,
    resetRateLimit,
    savedProfileIds,
    toggleSaveProfile,
    isProfileSaved,
    showToast,
  } = useApp();

  // Simple Distance & Location Filters State (no interest tags)
  const [activeDistanceFilter, setActiveDistanceFilter] = useState<number>(15);
  const [locationQuery, setLocationQuery] = useState<string>('');
  const [feedMode, setFeedMode] = useState<'all' | 'saved'>('all');
  const [showFiltersModal, setShowFiltersModal] = useState<boolean>(false);
  const [ageMin, setAgeMin] = useState<number>(18);
  const [ageMax, setAgeMax] = useState<number>(45);

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 6;

  // Quick Chat Request Composer Modal state
  const [requestTargetUser, setRequestTargetUser] = useState<User | null>(null);
  const [requestNote, setRequestNote] = useState<string>('');

  const isMaleUser = currentUser.gender === 'man';
  const rateStatus = getRateLimitStatus(currentUser.id);

  // Retrieve sanitized feed calculated via Haversine distance
  const rawFeed: ClientProfileView[] = getSanitizedFeed({
    radiusKm: activeDistanceFilter,
    ageMin,
    ageMax,
  });

  // Optional neighborhood/location & saved bookmark filter
  const allSanitizedProfiles = rawFeed.filter(item => {
    if (feedMode === 'saved' && !savedProfileIds.includes(item.user.id)) {
      return false;
    }
    if (locationQuery.trim()) {
      const q = locationQuery.trim().toLowerCase();
      return (
        (item.profile.location.neighborhood || '').toLowerCase().includes(q) ||
        item.user.name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalProfiles = allSanitizedProfiles.length;
  const currentFeedSlice = allSanitizedProfiles.slice(0, currentPage * itemsPerPage);
  const hasCustomFilters = activeDistanceFilter !== 15 || ageMin !== 18 || ageMax !== 45;

  const handleResetFilters = () => {
    setActiveDistanceFilter(25);
    setLocationQuery('');
    setFeedMode('all');
    setAgeMin(18);
    setAgeMax(50);
    setCurrentPage(1);
  };

  const findActiveChat = (targetUserId: string) => {
    return chats.find(
      c =>
        c.is_active &&
        ((c.user_a_id === currentUser.id && c.user_b_id === targetUserId) ||
          (c.user_b_id === currentUser.id && c.user_a_id === targetUserId))
    );
  };

  const handleOpenChatRequest = (targetUser: User) => {
    if (!currentUser.is_verified || currentUser.verification_status !== 'verified') {
      showToast('Please complete identity verification before sending chat requests.');
      setActiveScreen('auth');
      return;
    }
    setRequestTargetUser(targetUser);
    setRequestNote(`Hi ${targetUser.name.split(' ')[0]}, `);
  };

  const handleSubmitChatRequest = () => {
    if (!requestTargetUser) return;
    const recipientRequiresApproval =
      profiles[requestTargetUser.id]?.require_chat_approval !== false;
    const res = sendChatRequest(requestTargetUser.id, requestNote);
    if (res.success) {
      setRequestTargetUser(null);
      setRequestNote('');
      if (recipientRequiresApproval) {
        setActiveScreen('requests');
      }
    } else {
      showToast(res.error || 'Could not send chat request.');
    }
  };

  return (
    <div className="flex flex-col w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12 space-y-5">
      {/* Page Heading & Unified Filter Toolbar */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171c25] tracking-tight">
            Nearby
          </h1>
          <div className="flex items-center gap-2 text-xs text-[#5b403f] tabular-nums">
            <span className="font-semibold text-[#171c25]">
              {totalProfiles} verified {currentUser.gender === 'man' ? 'women' : 'members'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Within {activeDistanceFilter} km</span>
            {feedMode === 'saved' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#b81029]">Saved only</span>
              </>
            )}
          </div>
        </div>

        {/* Unified Responsive Search & Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          {/* Search Input */}
          <div className="flex-1 flex items-center bg-white rounded-2xl px-3.5 h-11 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
            <Search className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
            <input
              type="text"
              value={locationQuery}
              onChange={e => {
                setLocationQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search neighborhood or name..."
              className="w-full bg-transparent text-sm sm:text-xs text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
            />
            {locationQuery && (
              <button
                type="button"
                onClick={() => {
                  setLocationQuery('');
                  setCurrentPage(1);
                }}
                aria-label="Clear search"
                className="p-1 rounded-full text-[#5b403f] hover:text-[#171c25]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls: Segmented All/Saved + Distance + Filters */}
          <div className="flex items-center justify-between md:justify-end gap-2">
            <div className="flex items-center p-1 rounded-2xl bg-[#e4e8f6] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFeedMode('all');
                  setCurrentPage(1);
                }}
                className={`px-3.5 h-9 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  feedMode === 'all' ? 'bg-white text-[#171c25] shadow-xs' : 'text-[#5b403f] hover:text-[#171c25]'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedMode('saved');
                  setCurrentPage(1);
                }}
                className={`px-3.5 h-9 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  feedMode === 'saved' ? 'bg-white text-[#b81029] shadow-xs' : 'text-[#5b403f] hover:text-[#171c25]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${feedMode === 'saved' ? 'fill-current' : ''}`} />
                <span className="tabular-nums">
                  {savedProfileIds.length > 0 ? `Saved (${savedProfileIds.length})` : 'Saved'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFiltersModal(true)}
                className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-2xl bg-white text-xs font-bold text-[#171c25] border border-[#dee2f0] hover:bg-[#f0f3ff] transition-colors whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5 text-[#b81029]" />
                <span className="tabular-nums">{activeDistanceFilter} km</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5b403f]" />
              </button>

              <button
                type="button"
                onClick={() => setShowFiltersModal(true)}
                className={`inline-flex items-center gap-1.5 h-11 px-3.5 rounded-2xl text-xs font-bold border transition-colors whitespace-nowrap ${
                  hasCustomFilters
                    ? 'bg-[#b81029] text-white border-[#b81029]'
                    : 'bg-white text-[#171c25] border-[#dee2f0] hover:bg-[#f0f3ff]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Cards Grid */}
      {totalProfiles === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center space-y-3 border border-[#dee2f0] max-w-lg mx-auto w-full">
          <div className="w-12 h-12 rounded-full bg-[#ffdad8] text-[#b81029] flex items-center justify-center mx-auto">
            {feedMode === 'saved' ? <Bookmark className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </div>
          <h2 className="text-base font-bold text-[#171c25]">
            {feedMode === 'saved' ? 'No saved profiles yet' : 'No verified members found'}
          </h2>
          <p className="text-xs text-[#5b403f] max-w-xs mx-auto leading-relaxed">
            {feedMode === 'saved'
              ? 'Tap the bookmark icon on any profile to keep them handy here.'
              : 'Try expanding your distance radius or clearing your neighborhood search.'}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-11 px-5 bg-[#b81029] text-white text-xs font-bold rounded-full hover:bg-[#93000a] transition-colors"
          >
            {feedMode === 'saved' ? 'Browse All Profiles' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {currentFeedSlice.map(({ user, profile, display_distance }) => {
              const coverPhoto = profile.photos?.[0] || user.verification_selfie_url;
              const neighborhood = profile.location.neighborhood || 'New York, NY';
              const saved = isProfileSaved(user.id);
              const callable = canCallUser(user.id);
              const existingChat = findActiveChat(user.id);
              const outgoingPendingReq = chatRequests.find(
                r =>
                  r.sender_id === currentUser.id &&
                  r.recipient_id === user.id &&
                  r.status === 'pending'
              );
              const incomingPendingReq = chatRequests.find(
                r =>
                  r.sender_id === user.id &&
                  r.recipient_id === currentUser.id &&
                  r.status === 'pending'
              );

              return (
                <article
                  key={user.id}
                  className="flex flex-col rounded-3xl overflow-hidden bg-white border border-[#dee2f0] hover:border-[#c7cde0] transition-colors"
                >
                  {/* Photo Header — clickable to open full profile */}
                  <div
                    onClick={() => setSelectedProfileId(user.id)}
                    className="relative aspect-[4/4] w-full overflow-hidden bg-[#e4e8f6] cursor-pointer group"
                  >
                    <img
                      src={coverPhoto}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                    {/* Bookmark / Save Button (44px touch target) */}
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        toggleSaveProfile(user.id);
                      }}
                      aria-label={saved ? 'Remove from saved' : 'Save profile'}
                      title={saved ? 'Saved' : 'Save for later'}
                      className={`absolute top-3 right-3 w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
                        saved
                          ? 'bg-[#b81029] text-white shadow-md'
                          : 'bg-black/40 text-white hover:bg-black/60'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>

                    {/* Name & Location Overlay */}
                    <div className="absolute bottom-3.5 left-4 right-4 text-white space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h2 className="text-lg font-extrabold leading-tight truncate">
                            {user.name}
                          </h2>
                          {user.is_verified && (
                            <BadgeCheck className="w-4 h-4 text-[#7af7e8] stroke-[2.5] shrink-0" />
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-white/90 whitespace-nowrap shrink-0">
                          {user.last_active_at}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-white/90">
                        <MapPin className="w-3.5 h-3.5 text-[#ffdad8] shrink-0" />
                        <span className="truncate">{neighborhood}</span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap shrink-0 tabular-nums">
                          {display_distance}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bio & Actions */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                    <p className="text-xs text-[#171c25] leading-relaxed line-clamp-2 min-h-[2.25rem]">
                      {profile.bio || 'Say hello in DM to get to know each other.'}
                    </p>

                    {/* Action Row: Chat Request / Open Chat + View Profile (+ Audio/Video strictly if accepted) */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        {existingChat ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedChatId(existingChat.id);
                              setActiveScreen('chat_view');
                            }}
                            className="flex-1 h-11 px-3.5 rounded-xl bg-[#b81029] hover:bg-[#9c0d23] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Open Chat</span>
                          </button>
                        ) : incomingPendingReq ? (
                          <button
                            type="button"
                            onClick={() => respondToChatRequest(incomingPendingReq.id, 'accepted')}
                            className="flex-1 h-11 px-3.5 rounded-xl bg-[#008379] hover:bg-[#00685f] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept Request</span>
                          </button>
                        ) : outgoingPendingReq ? (
                          <button
                            type="button"
                            onClick={() => setActiveScreen('requests')}
                            className="flex-1 h-11 px-3.5 rounded-xl bg-[#eef7f6] hover:bg-[#ddf0ee] text-[#00685f] border border-[#008379]/25 text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Request Sent</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenChatRequest(user)}
                            className="flex-1 h-11 px-3.5 rounded-xl bg-[#b81029] hover:bg-[#9c0d23] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Chat Request</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedProfileId(user.id)}
                          className="h-11 px-3.5 rounded-xl bg-[#f0f3ff] hover:bg-[#e4e8f6] active:scale-[0.98] text-[#171c25] text-xs font-bold flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0"
                        >
                          <span>Profile</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#5b403f]" />
                        </button>
                      </div>

                      {callable && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => startCall(user, 'audio', existingChat?.id)}
                            className="h-10 px-3 rounded-xl bg-white hover:bg-[#eef7f6] border border-[#dee2f0] hover:border-[#008379]/40 text-[#008379] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-95 whitespace-nowrap"
                            title={`Audio call ${user.name}`}
                            aria-label={`Audio call ${user.name}`}
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Audio Call</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => startCall(user, 'video', existingChat?.id)}
                            className="h-10 px-3 rounded-xl bg-white hover:bg-[#fff0f1] border border-[#dee2f0] hover:border-[#b81029]/40 text-[#b81029] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-95 whitespace-nowrap"
                            title={`Video call ${user.name}`}
                            aria-label={`Video call ${user.name}`}
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Video Call</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls */}
          <div className="bg-white rounded-2xl p-3.5 px-4 border border-[#dee2f0] flex items-center justify-between text-xs">
            <span className="text-[#5b403f] font-medium tabular-nums">
              Showing {currentFeedSlice.length} of {totalProfiles}
            </span>

            {currentPage * itemsPerPage < totalProfiles ? (
              <button
                type="button"
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#171c25] hover:bg-black text-white font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Load More</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-xs font-semibold text-[#00685f] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> All profiles viewed
              </span>
            )}
          </div>
        </div>
      )}

      {/* Quiet Philosophy Note */}
      <div className="bg-[#f0f3ff] rounded-2xl p-4 flex items-start gap-3 border border-[#dee2f0]/70">
        <div className="w-9 h-9 rounded-full bg-[#fdbce2] text-[#814e6f] flex items-center justify-center shrink-0">
          <Heart className="w-4 h-4" />
        </div>
        <div className="space-y-0.5">
          <h3 className="text-xs font-bold text-[#171c25]">Simple Profiles, Real Conversations</h3>
          <p className="text-xs text-[#5b403f] leading-relaxed">
            Profiles stay focused on name, bio, and location. Accept a DM request to unlock chatting, audio calls, and video calls.
          </p>
        </div>
      </div>

      {/* Discovery Filters Modal */}
      {showFiltersModal && (
        <div
          onClick={() => setShowFiltersModal(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in slide-in-from-bottom-4 duration-200"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#dee2f0]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#b81029]" />
                <h3 className="text-base font-bold text-[#171c25]">Location & Age Filters</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFiltersModal(false)}
                aria-label="Close filters"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-gray-100 text-[#5b403f]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Distance Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#171c25]">Distance Radius</span>
                <span className="font-bold text-[#b81029] tabular-nums">
                  {activeDistanceFilter} km
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={activeDistanceFilter}
                onChange={e => {
                  setActiveDistanceFilter(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="w-full accent-[#b81029]"
              />
              <div className="flex justify-between text-[10px] text-[#5b403f] tabular-nums">
                <span>1 km</span>
                <span>15 km</span>
                <span>30 km</span>
                <span>50 km</span>
              </div>
            </div>

            {/* Age Range Sliders */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#171c25]">Age Range</span>
                <span className="font-bold text-[#814e6f] tabular-nums">
                  {ageMin} – {ageMax}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-[#5b403f] tabular-nums">Min: {ageMin}</label>
                  <input
                    type="range"
                    min={18}
                    max={40}
                    value={ageMin}
                    onChange={e => {
                      setAgeMin(Math.min(Number(e.target.value), ageMax - 1));
                      setCurrentPage(1);
                    }}
                    className="w-full accent-[#814e6f]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#5b403f] tabular-nums">Max: {ageMax}</label>
                  <input
                    type="range"
                    min={21}
                    max={60}
                    value={ageMax}
                    onChange={e => {
                      setAgeMax(Math.max(Number(e.target.value), ageMin + 1));
                      setCurrentPage(1);
                    }}
                    className="w-full accent-[#814e6f]"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex-1 h-11 rounded-full bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#171c25]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFiltersModal(false)}
                className="flex-1 h-11 bg-[#b81029] hover:bg-[#93000a] text-white font-bold text-xs rounded-full shadow-sm"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Chat Request Composer Modal */}
      {requestTargetUser && (
        <div
          onClick={() => setRequestTargetUser(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in slide-in-from-bottom-4 duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={
                    profiles[requestTargetUser.id]?.photos?.[0] ||
                    requestTargetUser.verification_selfie_url
                  }
                  alt={requestTargetUser.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#dee2f0] shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[#171c25] truncate">
                    Chat Request to {requestTargetUser.name.split(' ')[0]}
                  </h3>
                  <p className="text-[11px] text-[#5b403f] truncate">
                    {profiles[requestTargetUser.id]?.location?.neighborhood || 'Nearby'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestTargetUser(null)}
                aria-label="Close chat request composer"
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
                    Daily Chat Request Quota
                  </span>
                  <span className="tabular-nums">
                    {rateStatus.remaining}/{rateStatus.limit} left
                  </span>
                </div>
                <p className="text-[11px] leading-tight text-[#5b403f]">
                  Limited to 5 chat requests per 24 hours to keep conversations intentional.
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
              <label className="text-xs font-semibold text-[#5b403f]">
                Your introductory message
              </label>
              <textarea
                rows={4}
                maxLength={300}
                value={requestNote}
                onChange={e => setRequestNote(e.target.value)}
                placeholder={`Say hi to ${requestTargetUser.name.split(' ')[0]} and introduce yourself...`}
                className="w-full bg-[#f0f3ff] rounded-2xl p-3 text-sm text-[#171c25] resize-none focus:outline-none focus:ring-2 focus:ring-[#b81029]/30"
              />
              <div className="flex justify-between text-[11px] text-[#5b403f]">
                <span>Delivered to their chat requests inbox.</span>
                <span className="tabular-nums">{requestNote.length}/300</span>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-[#e9eefc] p-2.5 rounded-xl text-xs text-[#5b403f]">
              <Lock className="w-3.5 h-3.5 text-[#00685f] shrink-0" />
              <span>
                Full DM, audio calls, and video calls unlock once {requestTargetUser.name.split(' ')[0]} accepts.
              </span>
            </div>

            <button
              type="button"
              onClick={handleSubmitChatRequest}
              disabled={isMaleUser && rateStatus.isCapped}
              className={`w-full h-12 text-white font-bold text-sm rounded-full shadow-md flex items-center justify-center gap-2 transition-all ${
                isMaleUser && rateStatus.isCapped
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-[#b81029] hover:bg-[#db303f] active:scale-[0.98]'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>
                {isMaleUser && rateStatus.isCapped ? 'Daily Limit Reached' : 'Send Chat Request'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
