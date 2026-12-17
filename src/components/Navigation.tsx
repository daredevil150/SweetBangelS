import React from 'react';
import { useApp } from '../context/AppContext';
import { Compass, MessageCircle, ShieldCheck, User } from 'lucide-react';
import { ActiveScreen } from '../types';

export const Navigation: React.FC = () => {
  const { activeScreen, setActiveScreen, chatRequests, currentUser, totalUnreadMessagesCount } = useApp();

  // Calculate pending incoming requests + unread DM messages for the current user
  const pendingRequestsCount = chatRequests.filter(
    r => r.recipient_id === currentUser.id && r.status === 'pending'
  ).length;
  const totalInboxBadge = pendingRequestsCount + totalUnreadMessagesCount;

  const navItems: { screen: ActiveScreen; label: string; icon: React.FC<{ className?: string }> }[] = [
    { screen: 'browse', label: 'Browse', icon: Compass },
    { screen: 'requests', label: 'Messages', icon: MessageCircle },
    { screen: 'safety', label: 'Safety', icon: ShieldCheck },
    { screen: 'settings', label: 'Settings', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 w-full z-40 pb-safe bg-[#f9f9ff]/92 backdrop-blur-xl shadow-[0_-2px_12px_rgba(0,0,0,0.04)] border-t border-[#dee2f0]/70"
    >
      <div className="flex items-center justify-around h-16 px-2 max-w-lg mx-auto">
        {navItems.map(item => {
          const isActive = activeScreen === item.screen;
          const Icon = item.icon;
          return (
            <button
              key={item.screen}
              onClick={() => setActiveScreen(item.screen)}
              className={`min-w-[44px] min-h-[44px] flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative ${
                isActive ? 'text-[#b81029] font-bold' : 'text-[#5b403f] hover:text-[#171c25]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-6 h-6 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                {item.screen === 'requests' && totalInboxBadge > 0 && (
                  <span className="absolute -top-1 -right-2 bg-[#b81029] text-white text-[10px] font-bold h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center leading-none shadow-xs">
                    {totalInboxBadge > 99 ? '99+' : totalInboxBadge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
