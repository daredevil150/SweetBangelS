import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { ManifestoScreen } from './components/ManifestoScreen';
import { AuthScreen } from './components/AuthScreen';
import { ProfileSetupScreen } from './components/ProfileSetupScreen';
import { BrowseFeed } from './components/BrowseFeed';
import { RequestsScreen } from './components/RequestsScreen';
import { ConversationScreen } from './components/ConversationScreen';
import { SafetyScreen } from './components/SafetyScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AdminModerationDashboard } from './components/AdminModerationDashboard';
import { ProfileDetailsModal } from './components/ProfileDetailsModal';
import { ActiveCallModal } from './components/ActiveCallModal';
import { IncomingCallNotification } from './components/IncomingCallNotification';

const MainLayout: React.FC = () => {
  const { activeScreen, activeToast, selectedProfileId, isAuthenticated } = useApp();

  const showAuthOnly = !isAuthenticated;
  const isNavScreen =
    isAuthenticated && ['browse', 'requests', 'safety', 'settings'].includes(activeScreen);
  const isChatView = isAuthenticated && activeScreen === 'chat_view';

  return (
    <div className="min-h-screen bg-[#f9f9ff] text-[#171c25] flex flex-col selection:bg-[#ffdad8] selection:text-[#b81029]">
      {/* Toast Notification */}
      {activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 inset-x-4 z-50 flex justify-center pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="bg-[#171c25]/95 text-white backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl max-w-md text-xs font-semibold pointer-events-auto border border-white/10 text-center">
            {activeToast}
          </div>
        </div>
      )}

      {/* Persistent App Header (only when signed in and not in fullscreen chat or manifesto) */}
      {!showAuthOnly && !isChatView && activeScreen !== 'manifesto' && <Header />}

      {/* Main Screen Router */}
      <main
        className={`flex-1 w-full ${
          !showAuthOnly && !isChatView && activeScreen !== 'manifesto' ? 'pt-14 md:pt-16' : ''
        }`}
      >
        {showAuthOnly ? (
          <AuthScreen />
        ) : (
          <>
            {activeScreen === 'manifesto' && <ManifestoScreen />}
            {activeScreen === 'auth' && <AuthScreen />}
            {activeScreen === 'profile_edit' && <ProfileSetupScreen />}
            {activeScreen === 'browse' && <BrowseFeed />}
            {activeScreen === 'requests' && <RequestsScreen />}
            {activeScreen === 'chat_view' && <ConversationScreen />}
            {activeScreen === 'safety' && <SafetyScreen />}
            {activeScreen === 'settings' && <SettingsScreen />}
            {activeScreen === 'admin_moderation' && <AdminModerationDashboard />}
          </>
        )}
      </main>

      {/* Full Profile Details View / Modal */}
      {isAuthenticated && selectedProfileId && <ProfileDetailsModal />}

      {/* Global Active Video / Audio Call Overlay */}
      {isAuthenticated && <ActiveCallModal />}

      {/* Global Incoming Call Overlay (In-App Session & Call Waiting) */}
      {isAuthenticated && <IncomingCallNotification />}

      {/* Persistent Bottom Navigation */}
      {isNavScreen && <Navigation />}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
