import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Check,
  ChevronDown,
  UserCheck,
  RefreshCw,
  UserPlus,
  ShieldAlert,
  PhoneIncoming,
  Edit3,
  LogOut,
} from 'lucide-react';
import { ActiveScreen } from '../types';

export const Header: React.FC<{ title?: string }> = () => {
  const {
    currentUser,
    users,
    switchUser,
    activeScreen,
    setActiveScreen,
    resetAllData,
    livenessSubmissions,
    photoModerations,
    reports,
    chatRequests,
    totalUnreadMessagesCount,
    triggerIncomingCall,
    canCallUser,
    signOut,
  } = useApp();
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);

  // Total pending moderation items (fixed status key to match PhotoModerationRecord)
  const pendingLiveness = livenessSubmissions.filter(s => s.status === 'pending').length;
  const flaggedPhotos = photoModerations.filter(p => p.status === 'flagged_borderline').length;
  const pendingReports = reports.filter(r => r.status === 'pending').length;
  const totalModerationAlerts = pendingLiveness + flaggedPhotos + pendingReports;

  const pendingRequestsCount = chatRequests.filter(
    r => r.recipient_id === currentUser.id && r.status === 'pending'
  ).length;
  const totalInboxBadge = pendingRequestsCount + totalUnreadMessagesCount;

  const desktopNavItems: { screen: ActiveScreen; label: string; count?: number }[] = [
    { screen: 'browse', label: 'Browse' },
    { screen: 'requests', label: 'Messages', count: totalInboxBadge },
    { screen: 'safety', label: 'Safety' },
    { screen: 'settings', label: 'Settings' },
  ];

  const userAvatar =
    currentUser.verification_selfie_url ||
    (currentUser.gender === 'man'
      ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200'
      : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200');

  return (
    <header className="fixed top-0 w-full z-40 pt-safe bg-[#f9f9ff]/92 backdrop-blur-xl border-b border-[#dee2f0]/80">
      <div className="h-14 md:h-16 px-4 sm:px-6 max-w-5xl mx-auto flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveScreen('browse')}
          className="flex items-center gap-2 group text-left whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <div className="w-8 h-8 rounded-full bg-[#b81029] flex items-center justify-center text-white shadow-xs transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <span className="text-lg font-extrabold text-[#171c25] tracking-tight">sweetBangels</span>
        </button>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {desktopNavItems.map(item => {
            const isActive = activeScreen === item.screen;
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => setActiveScreen(item.screen)}
                className={`relative py-2 text-sm transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'font-bold text-[#b81029]'
                    : 'font-medium text-[#5b403f] hover:text-[#171c25]'
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="text-[11px] font-bold text-[#b81029] tabular-nums">
                    ({item.count > 99 ? '99+' : item.count})
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#b81029]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Account & Persona Menu */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowPersonaMenu(prev => !prev)}
            className="min-h-[44px] flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-[#e4e8f6]/70 transition-colors"
            aria-label="Account and workspace menu"
            aria-expanded={showPersonaMenu}
          >
            <div className="relative">
              <img
                src={userAvatar}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-white shadow-xs"
              />
              {currentUser.is_verified && (
                <span className="absolute -bottom-0.5 -right-0.5 bg-[#008379] text-white rounded-full w-3.5 h-3.5 flex items-center justify-center shadow-xs">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              )}
            </div>
            <span className="hidden sm:inline text-xs font-bold text-[#171c25] max-w-[110px] truncate">
              {currentUser.name.split(' ')[0]}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#5b403f]" />
          </button>

          {/* Click-outside backdrop + Dropdown */}
          {showPersonaMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowPersonaMenu(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl p-2 shadow-2xl border border-[#dee2f0] z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-2 border-b border-[#e4e8f6] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[#171c25]">Switch Account</div>
                    <p className="text-[11px] text-[#5b403f]">
                      Signed in as {currentUser.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScreen('profile_edit');
                      setShowPersonaMenu(false);
                    }}
                    className="text-xs font-bold text-[#b81029] hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="py-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                  {users.map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        switchUser(u.id);
                        setShowPersonaMenu(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                        u.id === currentUser.id
                          ? 'bg-[#ffdad8]/45 text-[#b81029]'
                          : 'hover:bg-[#f0f3ff]'
                      }`}
                    >
                      <img
                        src={
                          u.verification_selfie_url ||
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'
                        }
                        alt={u.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#171c25] truncate">{u.name}</span>
                          {u.is_verified && (
                            <UserCheck className="w-3 h-3 text-[#008379] shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-[#5b403f] truncate">
                          {u.gender === 'woman'
                            ? 'Browsable profile'
                            : 'Direct intro account'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="pt-1.5 border-t border-[#e4e8f6] space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScreen('admin_moderation');
                      setShowPersonaMenu(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[#171c25] hover:bg-[#f0f3ff] rounded-xl transition-colors text-left"
                  >
                    <span className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#ba1a1a]" />
                      <span>Safety Moderation Desk</span>
                    </span>
                    {totalModerationAlerts > 0 && (
                      <span className="text-[11px] font-bold text-[#ba1a1a] tabular-nums">
                        {totalModerationAlerts}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const testCaller = users.find(
                        u => u.id !== currentUser.id && canCallUser(u.id)
                      );
                      if (testCaller) {
                        triggerIncomingCall(testCaller, 'video');
                      }
                      setShowPersonaMenu(false);
                    }}
                    disabled={!users.some(u => u.id !== currentUser.id && canCallUser(u.id))}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#00685f] hover:bg-[#eef7f6] disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-colors text-left"
                  >
                    <PhoneIncoming className="w-4 h-4 text-[#008379]" />
                    <span>Simulate Incoming Call</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveScreen('auth');
                      setShowPersonaMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#171c25] hover:bg-[#f0f3ff] rounded-xl transition-colors text-left"
                  >
                    <UserPlus className="w-4 h-4 text-[#b81029]" />
                    <span>Sign In / Create Account</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                      setShowPersonaMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#5b403f] hover:bg-[#f0f3ff] rounded-xl transition-colors text-left"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reset Sample Data</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowPersonaMenu(false);
                      signOut();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-[#ba1a1a] hover:bg-[#ffdad6]/40 rounded-xl transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
