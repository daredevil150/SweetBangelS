import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BadgeCheck,
  Edit3,
  Sliders,
  Bell,
  Lock,
  Trash2,
  HelpCircle,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
  LogOut,
} from 'lucide-react';

export const SettingsScreen: React.FC = () => {
  const { currentUser, profiles, updateProfile, setActiveScreen, resetAllData, signOut, showToast } = useApp();

  const profile = profiles[currentUser.id];
  const radius = profile?.visibility_radius_km ?? 10;
  const showInDiscover = profile?.is_browsable ?? currentUser.gender === 'woman';
  const requireApproval = profile?.require_chat_approval !== false;
  const hideDistance = profile?.hide_distance === true;
  const incognito = profile?.incognito_mode === true;

  const [notifyRequests, setNotifyRequests] = useState(true);
  const [notifyMessages, setNotifyMessages] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const age = (() => {
    const birthDate = new Date(currentUser.dob);
    if (isNaN(birthDate.getTime())) return 25;
    const today = new Date();
    let computed = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      computed--;
    }
    return computed;
  })();

  const avatarUrl =
    currentUser.verification_selfie_url ||
    profile?.photos?.[0] ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200';

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12 space-y-6">
      {/* Page Title & Profile Summary Card */}
      <div className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171c25] tracking-tight">
          Settings
        </h1>

        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#dee2f0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={avatarUrl}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover border border-[#dee2f0]"
              />
              {currentUser.is_verified && (
                <span className="absolute -bottom-1 -right-1 bg-[#008379] text-white p-0.5 rounded-full shadow-xs">
                  <BadgeCheck className="w-4 h-4 stroke-[2.5]" />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-base font-extrabold text-[#171c25] truncate">
                {currentUser.name}, {age}
              </div>
              <div className="text-xs text-[#5b403f] flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-[#00685f]">Verified Member</span>
                <span aria-hidden="true">·</span>
                <span>{profile?.location?.neighborhood || 'New York, NY'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveScreen('profile_edit')}
            className="h-11 px-4 rounded-xl bg-[#f0f3ff] hover:bg-[#e4e8f6] text-[#171c25] text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Responsive 2-Column Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Left Column: Discovery & Notifications */}
        <div className="space-y-5">
          {/* Discovery & Proximity Preferences */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#171c25]">
              <Sliders className="w-4 h-4 text-[#b81029]" />
              <h2>Discovery & Proximity</h2>
            </div>

            {/* Radius */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#171c25]">Discovery Radius</span>
                <span className="font-bold text-[#b81029] tabular-nums">{radius} km</span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={radius}
                onChange={e =>
                  updateProfile(currentUser.id, {
                    visibility_radius_km: Number(e.target.value),
                  })
                }
                className="w-full accent-[#b81029]"
              />
              <div className="flex justify-between text-[11px] text-[#5b403f] tabular-nums">
                <span>1 km</span>
                <span>25 km</span>
                <span>50 km</span>
              </div>
            </div>

            <div className="h-px bg-[#dee2f0]/70" />

            {/* Show in Discover feed (strictly for women) */}
            {currentUser.gender === 'woman' ? (
              <div className="flex items-center justify-between gap-3 py-1">
                <div>
                  <div className="text-xs font-bold text-[#171c25]">Show me in Browse feed</div>
                  <p className="text-[11px] text-[#5b403f] leading-relaxed">
                    Pause visibility without losing active conversations or connections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateProfile(currentUser.id, { is_browsable: !showInDiscover })
                  }
                  aria-label="Toggle feed visibility"
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                    showInDiscover ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                      showInDiscover ? 'translate-x-5' : 'translate-x-0.5'
                    } mt-0.5`}
                  />
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#f0f3ff] text-xs text-[#5b403f] flex items-start gap-2 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#008379] shrink-0 mt-0.5" />
                <span>
                  Men profiles are shared directly when you send an introduction request.
                </span>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#171c25]">
              <Bell className="w-4 h-4 text-[#814e6f]" />
              <h2>Notifications</h2>
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <div className="text-xs font-bold text-[#171c25]">New Chat Requests</div>
                <p className="text-[11px] text-[#5b403f]">
                  Alerts when someone sends you an introductory note.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifyRequests(!notifyRequests)}
                aria-label="Toggle chat request notifications"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  notifyRequests ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    notifyRequests ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>

            <div className="h-px bg-[#dee2f0]/70" />

            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <div className="text-xs font-bold text-[#171c25]">Direct Messages & Calls</div>
                <p className="text-[11px] text-[#5b403f]">
                  Instant alerts when accepted connections message or call you.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifyMessages(!notifyMessages)}
                aria-label="Toggle direct message notifications"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  notifyMessages ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    notifyMessages ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Privacy & Account Actions */}
        <div className="space-y-5">
          {/* Privacy & Interaction Model (Synced live with SafetyScreen) */}
          <div className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#171c25]">
              <Lock className="w-4 h-4 text-[#008379]" />
              <h2>Privacy & Interaction</h2>
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <div className="text-xs font-bold text-[#171c25]">Require Chat Approval</div>
                <p className="text-[11px] text-[#5b403f] leading-relaxed">
                  New introductions require your explicit accept before DM and calls unlock.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProfile(currentUser.id, {
                    require_chat_approval: !requireApproval,
                  })
                }
                aria-label="Toggle require chat approval"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  requireApproval ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    requireApproval ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>

            <div className="h-px bg-[#dee2f0]/70" />

            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <div className="text-xs font-bold text-[#171c25]">Hide Distance from Profile</div>
                <p className="text-[11px] text-[#5b403f] leading-relaxed">
                  Show your neighborhood only instead of distance in km.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProfile(currentUser.id, { hide_distance: !hideDistance })
                }
                aria-label="Toggle hide distance"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  hideDistance ? 'bg-[#008379]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    hideDistance ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>

            <div className="h-px bg-[#dee2f0]/70" />

            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <div className="text-xs font-bold text-[#171c25]">Incognito Mode</div>
                <p className="text-[11px] text-[#5b403f] leading-relaxed">
                  Only people you connect with can view your profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProfile(currentUser.id, { incognito_mode: !incognito })
                }
                aria-label="Toggle incognito mode"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  incognito ? 'bg-[#008379]' : 'bg-[#dee2f0]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    incognito ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`}
                />
              </button>
            </div>
          </div>

          {/* Account Actions */}
          <div className="bg-white rounded-3xl p-2 border border-[#dee2f0] divide-y divide-[#dee2f0]/60 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveScreen('manifesto')}
              className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between hover:bg-[#f0f3ff] rounded-2xl transition-colors text-left text-[#171c25]"
            >
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-4 h-4 text-[#814e6f]" />
                <span>Community Guidelines & Manifesto</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#5b403f]" />
            </button>

            <button
              type="button"
              onClick={() => resetAllData()}
              className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between hover:bg-[#f0f3ff] rounded-2xl transition-colors text-left text-[#00685f]"
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4" />
                <span>Reset Sample Records & State</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#5b403f]" />
            </button>

            <button
              type="button"
              onClick={() => signOut()}
              className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between hover:bg-[#f0f3ff] rounded-2xl transition-colors text-left text-[#171c25]"
            >
              <div className="flex items-center gap-2.5">
                <LogOut className="w-4 h-4 text-[#b81029]" />
                <span>Sign Out</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#5b403f]" />
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between hover:bg-[#ffdad6]/40 rounded-2xl transition-colors text-left text-[#ba1a1a]"
            >
              <div className="flex items-center gap-2.5">
                <Trash2 className="w-4 h-4" />
                <span>Delete Account & Biometric Hash</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#ba1a1a]" />
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          onClick={() => setShowDeleteModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-3 shadow-2xl border border-[#dee2f0]"
          >
            <h3 className="text-base font-bold text-[#ba1a1a]">Delete Account?</h3>
            <p className="text-xs text-[#5b403f] leading-relaxed">
              This will permanently delete your profile, photos, biometric mesh hash, and conversation history. This action cannot be undone.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 h-11 bg-gray-100 hover:bg-gray-200 text-[#171c25] rounded-full text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setShowDeleteModal(false);
                  showToast('Account deleted permanently.');
                }}
                className="flex-1 h-11 bg-[#ba1a1a] hover:bg-[#93000a] text-white rounded-full text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
