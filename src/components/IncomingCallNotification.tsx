import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Phone,
  PhoneOff,
  PhoneCall,
  Video,
  BadgeCheck,
  Pause,
  PhoneForwarded,
  Shield,
  Volume2,
  AlertCircle,
  X,
} from 'lucide-react';

export const IncomingCallNotification: React.FC = () => {
  const {
    incomingCallNotification,
    activeCall,
    profiles,
    dismissIncomingCall,
    acceptIncomingCall,
  } = useApp();

  const [ringWave, setRingWave] = useState(0);

  // Periodic waveform animation tick
  useEffect(() => {
    if (!incomingCallNotification) return;

    const interval = setInterval(() => {
      setRingWave(prev => (prev + 1) % 4);
    }, 450);

    return () => clearInterval(interval);
  }, [incomingCallNotification]);

  // Auto-timeout after 35s if unanswered
  useEffect(() => {
    if (!incomingCallNotification) return;

    const timer = setTimeout(() => {
      dismissIncomingCall('Missed call (no answer)');
    }, 35000);

    return () => clearTimeout(timer);
  }, [incomingCallNotification, dismissIncomingCall]);

  if (!incomingCallNotification) return null;

  const { caller, type, receivedAt } = incomingCallNotification;
  const isVideo = type === 'video';
  const isInActiveCall = activeCall && activeCall.status === 'connected';

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // -----------------------------------------------------------
  // CASE 1: USER IS CURRENTLY IN AN ACTIVE CALL (CALL WAITING)
  // -----------------------------------------------------------
  if (isInActiveCall) {
    return (
      <aside
        aria-label="Call Waiting Notification"
        className="fixed inset-x-3 top-4 sm:top-6 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-70 w-auto sm:w-[460px] animate-in slide-in-from-top-6 duration-300 pointer-events-auto"
      >
        <div className="bg-[#12161f]/95 backdrop-blur-xl border-2 border-amber-500/50 rounded-3xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] text-white ring-1 ring-amber-500/30">
          {/* Header Tag */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 font-mono">
                Call Waiting · Secondary Request
              </span>
            </div>

            <button
              onClick={() => dismissIncomingCall()}
              className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Decline quietly"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Caller Profile & Context Info */}
          <div className="py-4 flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="absolute -inset-1.5 rounded-full bg-amber-500/30 animate-pulse" />
              <img
                src={caller.verification_selfie_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                alt={caller.name}
                referrerPolicy="no-referrer"
                className="relative w-14 h-14 rounded-full object-cover border-2 border-amber-400 shadow-md"
              />
              {caller.is_verified && (
                <div className="absolute bottom-0 right-0 bg-[#008379] p-1 rounded-full border-2 border-[#12161f]">
                  <BadgeCheck className="w-3 h-3 text-white" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="font-bold text-base text-white truncate">{caller.name}</h4>
                <span className="text-[11px] text-zinc-400 truncate">
                  · {profiles[caller.id]?.location?.neighborhood || 'Nearby'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-amber-200 mt-0.5">
                {isVideo ? <Video className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                <span className="font-medium">Incoming {isVideo ? 'HD Video' : 'Voice'} Call</span>
              </div>

              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-400 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">
                  Active session with <strong className="text-zinc-200">{activeCall.partner.name}</strong> ({formatTimer(activeCall.durationSeconds)})
                </span>
              </div>
            </div>
          </div>

          {/* 3 Call-Waiting Actions */}
          <div className="pt-2 grid grid-cols-3 gap-2">
            {/* Option 1: Decline */}
            <button
              onClick={() => dismissIncomingCall()}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 transition-all active:scale-95 group"
              title="Decline this secondary call"
            >
              <div className="w-8 h-8 rounded-full bg-red-600 group-hover:bg-red-700 text-white flex items-center justify-center shadow-md">
                <PhoneOff className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold">Decline</span>
            </button>

            {/* Option 2: End & Accept */}
            <button
              onClick={() => acceptIncomingCall('replace')}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 border border-rose-500/30 transition-all active:scale-95 group"
              title="Hang up active call and answer new caller"
            >
              <div className="w-8 h-8 rounded-full bg-rose-600 group-hover:bg-rose-700 text-white flex items-center justify-center shadow-md">
                <PhoneForwarded className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold text-center leading-tight">End & Accept</span>
            </button>

            {/* Option 3: Hold & Accept (Recommended) */}
            <button
              onClick={() => acceptIncomingCall('hold')}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200 border border-emerald-500/40 ring-1 ring-emerald-500/30 transition-all active:scale-95 group"
              title="Hold current call and answer new caller"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-500 group-hover:bg-emerald-600 text-white flex items-center justify-center shadow-md animate-pulse">
                {isVideo ? <Video className="w-4 h-4" /> : <PhoneCall className="w-4 h-4" />}
              </div>
              <span className="text-[11px] font-bold text-center leading-tight text-emerald-300">
                Hold & Accept
              </span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  // -----------------------------------------------------------
  // CASE 2: USER IS IN AN ACTIVE IN-APP SESSION (BROWSING / CHATTING)
  // -----------------------------------------------------------
  return (
    <aside
      aria-label="Incoming Call Notification"
      className="fixed inset-x-3 top-4 sm:top-6 sm:inset-x-auto sm:right-6 sm:w-[390px] z-70 animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-auto"
    >
      <div className="relative bg-[#171c25]/95 backdrop-blur-xl border border-white/20 rounded-3xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)] text-white overflow-hidden ring-1 ring-white/10">
        {/* Subtle Ambient Glowing Accent Border */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-[#7af7e8] to-emerald-500 animate-pulse" />

        <div className="flex items-center justify-between gap-3">
          {/* Left: Caller Avatar with Live Ringing Pulse */}
          <div className="relative shrink-0">
            <div className="absolute -inset-1 rounded-full bg-emerald-500/40 animate-ping duration-1000" />
            <img
              src={caller.verification_selfie_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
              alt={caller.name}
              referrerPolicy="no-referrer"
              className="relative w-12 h-12 rounded-full object-cover border-2 border-emerald-400 shadow-md"
            />
            {caller.is_verified && (
              <div className="absolute bottom-0 right-0 bg-[#008379] p-0.5 rounded-full border border-[#171c25]">
                <BadgeCheck className="w-3 h-3 text-white" />
              </div>
            )}
          </div>

          {/* Center: Caller Details */}
          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-white truncate">{caller.name}</span>
              <span className="text-[11px] text-emerald-300 font-medium whitespace-nowrap">
                · Accepted
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-emerald-300 mt-0.5">
              {isVideo ? <Video className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
              <span className="font-semibold">Incoming {isVideo ? 'Video' : 'Voice'} Call</span>
            </div>

            {/* Audio Wave Indicator */}
            <div className="flex items-center gap-1 mt-1.5">
              <span className="text-[10px] text-zinc-400 font-mono">Ringing</span>
              <div className="flex items-center gap-0.5 ml-1">
                {[0, 1, 2, 3].map(i => (
                  <span
                    key={i}
                    style={{
                      height: `${((i + ringWave) % 4) * 3 + 4}px`,
                    }}
                    className="w-1 rounded-full bg-emerald-400 transition-all duration-300"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right: Quick Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Decline Button */}
            <button
              onClick={() => dismissIncomingCall()}
              className="w-11 h-11 rounded-full bg-red-600 hover:bg-red-700 active:scale-90 text-white flex items-center justify-center shadow-lg transition-all"
              title="Decline Call"
            >
              <PhoneOff className="w-5 h-5" />
            </button>

            {/* Accept Button */}
            <button
              onClick={() => acceptIncomingCall('replace')}
              className="w-11 h-11 rounded-full bg-emerald-500 hover:bg-emerald-600 active:scale-90 text-white flex items-center justify-center shadow-lg transition-all animate-bounce"
              title="Accept Call"
            >
              {isVideo ? <Video className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
