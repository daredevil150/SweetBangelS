import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Minimize2,
  Maximize2,
  RefreshCw,
  Sparkles,
  Shield,
  ShieldAlert,
  BadgeCheck,
  Lock,
  Radio,
  Eye,
  Camera,
  Check,
  Wifi,
  WifiOff,
  AlertTriangle,
  Activity,
  X,
  PhoneIncoming,
  Pause,
} from 'lucide-react';
import { ReportModal } from './ReportModal';

export type ConnectionQuality = 'excellent' | 'good' | 'fair' | 'poor';

interface SignalBarsProps {
  bars: number;
  isLowBandwidth?: boolean;
}

const SignalBars: React.FC<SignalBarsProps> = ({ bars, isLowBandwidth }) => {
  return (
    <div className="flex items-end gap-[2px] h-3.5" title={`Signal: ${bars}/4 bars`}>
      {[1, 2, 3, 4].map(idx => {
        const isActive = idx <= bars;
        let activeColor = 'bg-emerald-400';
        if (bars === 3) activeColor = 'bg-lime-400';
        if (bars === 2) activeColor = 'bg-amber-400';
        if (bars <= 1 || isLowBandwidth) activeColor = 'bg-red-500';

        return (
          <span
            key={idx}
            style={{ height: `${idx * 25}%` }}
            className={`w-[3px] rounded-[1px] transition-all duration-300 ${
              isActive ? activeColor : 'bg-white/20'
            } ${isLowBandwidth && idx === 1 ? 'animate-pulse' : ''}`}
          />
        );
      })}
    </div>
  );
};

export const ActiveCallModal: React.FC = () => {
  const {
    activeCall,
    heldCall,
    swapHeldCall,
    endHeldCall,
    triggerIncomingCall,
    users,
    profiles,
    currentUser,
    isCallMinimized,
    setIsCallMinimized,
    answerCall,
    endCall,
    toggleCallMute,
    toggleCallVideo,
    toggleCallSpeaker,
    toggleCallBlur,
    flipCamera,
    switchCallType,
    canCallUser,
    showToast,
  } = useApp();

  const secondaryCaller =
    users.find(
      u => u.id !== currentUser.id && u.id !== activeCall?.partner.id && canCallUser(u.id)
    ) || null;

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [pipPosition, setPipPosition] = useState<'top-right' | 'bottom-right' | 'top-left'>('top-right');
  const [partnerTalking, setPartnerTalking] = useState(true);

  // Network & Bandwidth Connection State
  const [connectionQuality, setConnectionQuality] = useState<ConnectionQuality>('excellent');
  const [showNetworkPopover, setShowNetworkPopover] = useState(false);
  const [isWarningDismissed, setIsWarningDismissed] = useState(false);
  const [latencyMs, setLatencyMs] = useState(28);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Realistic Latency Fluctuation
  useEffect(() => {
    if (activeCall?.status !== 'connected') return;

    const interval = setInterval(() => {
      setLatencyMs(() => {
        let base = 28;
        let spread = 8;
        if (connectionQuality === 'good') {
          base = 65;
          spread = 15;
        } else if (connectionQuality === 'fair') {
          base = 145;
          spread = 25;
        } else if (connectionQuality === 'poor') {
          base = 340;
          spread = 60;
        }
        const jitter = Math.floor(Math.random() * spread) - Math.floor(spread / 2);
        return Math.max(12, base + jitter);
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [activeCall?.status, connectionQuality]);

  // Reset dismissed warning whenever quality changes to poor
  useEffect(() => {
    if (connectionQuality === 'poor') {
      setIsWarningDismissed(false);
    }
  }, [connectionQuality]);

  // Periodic partner talking animation
  useEffect(() => {
    if (activeCall?.status !== 'connected') return;
    const interval = setInterval(() => {
      setPartnerTalking(prev => !prev);
    }, 2800);
    return () => clearInterval(interval);
  }, [activeCall?.status]);

  // Request actual camera/microphone stream when connected or outgoing video
  useEffect(() => {
    if (!activeCall) return;

    let isMounted = true;

    async function initMedia() {
      if (activeCall?.status !== 'connected') return;

      const wantVideo = activeCall.type === 'video' && !activeCall.isVideoOff;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: wantVideo
            ? {
                facingMode: activeCall.facingMode,
                width: { ideal: 720 },
                height: { ideal: 1280 },
              }
            : false,
          audio: true,
        });

        if (!isMounted) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        localStreamRef.current = stream;
        setHasCameraPermission(wantVideo);

        if (wantVideo && localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn('Local media access restricted or not granted:', err);
        if (isMounted) setHasCameraPermission(false);
      }
    }

    initMedia();

    return () => {
      isMounted = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
    };
  }, [activeCall?.status, activeCall?.type, activeCall?.isVideoOff, activeCall?.facingMode]);

  // Update track enabled state on mute or video toggles
  useEffect(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(t => {
        t.enabled = !activeCall?.isMuted;
      });
      localStreamRef.current.getVideoTracks().forEach(t => {
        t.enabled = !activeCall?.isVideoOff;
      });
    }
  }, [activeCall?.isMuted, activeCall?.isVideoOff]);

  if (!activeCall) return null;

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const partner = activeCall.partner;
  const partnerLocation =
    profiles[partner.id]?.location?.neighborhood || 'Nearby';
  const isVideo = activeCall.type === 'video';

  // ----------------------------------------------------
  // Minimized Floating Pill View
  // ----------------------------------------------------
  if (isCallMinimized) {
    return (
      <div className="fixed bottom-20 right-4 z-50 animate-in fade-in slide-in-from-bottom-4">
        <div
          onClick={() => setIsCallMinimized(false)}
          className="bg-[#171c25]/95 text-white backdrop-blur-md px-3.5 py-2.5 rounded-full shadow-2xl flex items-center gap-3 border border-white/15 cursor-pointer hover:bg-[#171c25] transition-all group"
        >
          <div className="relative">
            <img
              src={partner.verification_selfie_url}
              alt={partner.name}
              className="w-8 h-8 rounded-full object-cover border border-white/20"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#008379] border-2 border-[#171c25]" />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold">{partner.name}</span>
              {isVideo ? (
                <Video className="w-3 h-3 text-[#7af7e8]" />
              ) : (
                <Phone className="w-3 h-3 text-[#7af7e8]" />
              )}
              {connectionQuality === 'poor' && (
                <span title="Low Bandwidth Connection" className="text-amber-400 flex items-center ml-0.5">
                  <AlertTriangle className="w-3 h-3 animate-pulse" />
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[10px] text-zinc-300 font-mono">
              <span>
                {activeCall.status === 'connected'
                  ? formatTimer(activeCall.durationSeconds)
                  : 'Connecting...'}
              </span>
              {activeCall.status === 'connected' && (
                <>
                  <span className="text-zinc-500">·</span>
                  <span className={connectionQuality === 'poor' ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                    {connectionQuality === 'poor' ? 'Low BW' : `${latencyMs}ms`}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              onClick={e => {
                e.stopPropagation();
                toggleCallMute();
              }}
              className={`p-1.5 rounded-full transition-colors ${
                activeCall.isMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title={activeCall.isMuted ? 'Unmute' : 'Mute'}
            >
              {activeCall.isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={e => {
                e.stopPropagation();
                endCall();
              }}
              className="p-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors"
              title="Hang Up"
            >
              <PhoneOff className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsCallMinimized(false)}
              className="p-1 rounded-full text-zinc-400 group-hover:text-white"
              title="Maximize Call"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Full-Screen Call Interface
  // ----------------------------------------------------
  return (
    <>
      <div className="fixed inset-0 z-50 bg-[#0f131a] text-white flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-200">
        {/* Background Atmosphere */}
        <div className="absolute inset-0 pointer-events-none opacity-40">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-gradient-to-tr from-[#b81029]/30 to-[#008379]/30 blur-3xl" />
        </div>

        {/* Top Header Bar */}
        <header className="relative z-20 pt-safe px-4 pt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCallMinimized(true)}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white transition-colors"
              title="Minimize call to floating window"
            >
              <Minimize2 className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-xs">
              <Lock className="w-3 h-3 text-[#7af7e8]" />
              <span className="font-semibold text-white/90">E2E Encrypted</span>
            </div>
          </div>

          {/* Center/Right Connection Strength & Low Bandwidth Indicator */}
          <div className="flex items-center gap-2">
            {activeCall.status === 'connected' && (
              <button
                onClick={() => setShowNetworkPopover(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border text-xs transition-all shadow-sm ${
                  connectionQuality === 'poor'
                    ? 'bg-amber-950/80 border-amber-500/70 text-amber-200 hover:bg-amber-900/90 ring-1 ring-amber-500/50'
                    : 'bg-white/10 border-white/10 hover:bg-white/20 text-white/90'
                }`}
                title={
                  connectionQuality === 'poor'
                    ? 'Low Bandwidth Detected — Click for network telemetry'
                    : `Connection: ${connectionQuality.toUpperCase()} (${latencyMs}ms) — Click for diagnostics`
                }
              >
                {connectionQuality === 'poor' ? (
                  <>
                    <div className="flex items-center gap-1 text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
                      <WifiOff className="w-3 h-3" />
                    </div>
                    <span className="font-bold text-amber-300">Low Bandwidth</span>
                    <SignalBars bars={1} isLowBandwidth />
                  </>
                ) : (
                  <>
                    <SignalBars
                      bars={
                        connectionQuality === 'excellent' ? 4 : connectionQuality === 'good' ? 3 : 2
                      }
                    />
                    <span className="font-mono text-[11px] text-white/90">{latencyMs}ms</span>
                  </>
                )}
              </button>
            )}

            {/* Test Call Waiting Trigger */}
            {activeCall.status === 'connected' && secondaryCaller && (
              <button
                onClick={() => {
                  triggerIncomingCall(secondaryCaller, 'video');
                  showToast(`Simulated incoming call from ${secondaryCaller.name}`);
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/30 text-xs transition-colors shadow-sm"
                title="Test receiving an incoming call while on this active call"
              >
                <PhoneIncoming className="w-3.5 h-3.5" />
                <span className="font-semibold">Simulate 2nd Call</span>
              </button>
            )}

            <button
              onClick={() => setShowReportModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-500/20 text-red-200 hover:bg-red-500/30 border border-red-500/30 text-xs transition-colors"
              title="In-call safety report"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="font-medium">Report</span>
            </button>
          </div>
        </header>

        {/* Held Call Banner (when another call is placed on hold) */}
        {heldCall && (
          <div className="relative z-20 px-4 pt-2 pb-1 animate-in slide-in-from-top-2 duration-200">
            <div className="max-w-md mx-auto bg-[#171d2b]/95 border border-amber-500/50 backdrop-blur-md rounded-2xl p-2.5 px-3.5 flex items-center justify-between gap-3 text-white shadow-xl ring-1 ring-amber-500/30">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 shrink-0">
                  <Pause className="w-4 h-4 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-amber-200">1 Call on Hold</span>
                    <span className="text-[10px] text-zinc-400">·</span>
                    <span className="text-xs font-semibold text-white truncate">{heldCall.partner.name}</span>
                  </div>
                  <p className="text-[11px] text-zinc-300 truncate">
                    Tap Swap to switch between conversations
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={swapHeldCall}
                  className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#12161f] text-xs font-bold transition-all shadow"
                >
                  Swap
                </button>
                <button
                  onClick={endHeldCall}
                  className="p-1 rounded-lg text-zinc-400 hover:text-red-300 hover:bg-red-500/20 transition-colors"
                  title="End held call"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Low-Bandwidth Warning Banner */}
        {activeCall.status === 'connected' && connectionQuality === 'poor' && !isWarningDismissed && (
          <div className="relative z-20 px-4 pt-2 pb-1 animate-in slide-in-from-top-2 duration-200">
            <div className="max-w-md mx-auto bg-amber-950/90 border border-amber-500/60 backdrop-blur-md rounded-2xl p-2.5 px-3.5 flex items-center justify-between gap-3 text-amber-100 shadow-2xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-xl bg-amber-500/25 border border-amber-500/50 text-amber-300 shrink-0">
                  <WifiOff className="w-4 h-4 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-200 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-400 inline" />
                      Low Bandwidth Warning
                    </span>
                    <span className="text-[10px] bg-amber-500/30 text-amber-200 px-1.5 py-0.5 rounded font-mono font-bold">
                      115 kbps
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-100/80 truncate">
                    {isVideo
                      ? 'Audio prioritized; video bitrate lowered to prevent dropouts'
                      : 'Network unstable; voice connection optimized'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setShowNetworkPopover(true)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 font-semibold transition-colors"
                >
                  Stats
                </button>
                <button
                  onClick={() => setIsWarningDismissed(true)}
                  className="p-1 rounded-lg hover:bg-amber-500/20 text-amber-300 transition-colors"
                  title="Dismiss warning banner"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* OUTGOING RINGING STATE */}
        {/* ------------------------------------------------ */}
        {activeCall.status === 'outgoing_ringing' && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center space-y-6">
            <div className="relative">
              {/* Pulsing Concentric Rings */}
              <div className="absolute -inset-4 rounded-full bg-[#b81029]/20 animate-ping duration-1000" />
              <div className="absolute -inset-8 rounded-full bg-[#b81029]/10 animate-pulse duration-1500" />
              <img
                src={partner.verification_selfie_url}
                alt={partner.name}
                className="relative w-32 h-32 rounded-full object-cover shadow-2xl border-4 border-white/20"
              />
              <div className="absolute bottom-1 right-1 bg-[#008379] p-1.5 rounded-full border-2 border-[#0f131a] shadow-md">
                <BadgeCheck className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-white flex items-center justify-center gap-2">
                <span>{partner.name}</span>
              </h2>
              <p className="text-xs uppercase tracking-widest text-[#7af7e8] font-bold">
                Calling · 100% Liveness Verified
              </p>
              <p className="text-xs text-white/60">
                {isVideo ? 'Requesting HD video connection...' : 'Requesting secure voice connection...'}
              </p>
            </div>

            {/* Quick Simulation Trigger for testing */}
            <div className="pt-2">
              <button
                type="button"
                onClick={answerCall}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs text-zinc-300 hover:text-white border border-white/15 flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Radio className="w-3 h-3 text-[#7af7e8] animate-pulse" />
                <span>Simulate Immediate Answer</span>
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* INCOMING RINGING STATE */}
        {/* ------------------------------------------------ */}
        {activeCall.status === 'incoming_ringing' && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center space-y-6">
            <div className="relative">
              <div className="absolute -inset-4 rounded-full bg-emerald-500/20 animate-ping duration-1000" />
              <div className="absolute -inset-8 rounded-full bg-emerald-500/10 animate-pulse duration-1500" />
              <img
                src={partner.verification_selfie_url}
                alt={partner.name}
                className="relative w-32 h-32 rounded-full object-cover shadow-2xl border-4 border-emerald-400/40"
              />
              <div className="absolute bottom-1 right-1 bg-[#008379] p-1.5 rounded-full border-2 border-[#0f131a] shadow-md">
                <BadgeCheck className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-white">{partner.name}</h2>
              <p className="text-xs uppercase tracking-widest text-emerald-400 font-bold">
                Incoming {isVideo ? 'Video Call' : 'Voice Call'}
              </p>
              <p className="text-xs text-white/70">
                Verified member · {partnerLocation}
              </p>
            </div>

            <div className="flex items-center gap-6 pt-4">
              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={() => endCall('Call declined')}
                  className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
                  title="Decline"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
                <span className="text-xs font-semibold text-white/80">Decline</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={answerCall}
                  className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95 animate-bounce"
                  title="Accept"
                >
                  {isVideo ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
                </button>
                <span className="text-xs font-semibold text-emerald-300">Accept</span>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* CONNECTED STATE: VIDEO CALL */}
        {/* ------------------------------------------------ */}
        {activeCall.status === 'connected' && isVideo && (
          <div className="relative flex-1 w-full h-full flex flex-col justify-between overflow-hidden">
            {/* Main Remote Partner Video Stream Container */}
            <div className="absolute inset-0 z-0 bg-zinc-950 flex items-center justify-center">
              <div className="relative w-full h-full overflow-hidden">
                <img
                  src={partner.verification_selfie_url}
                  alt={partner.name}
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    partnerTalking ? 'scale-105 filter brightness-105' : 'scale-100'
                  }`}
                />
                {/* Subtle Cinematic Ambient Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#0f131a]/60 via-transparent to-[#0f131a]/85 pointer-events-none" />

                {/* Partner Live Speaking Waveform */}
                <div className="absolute bottom-28 left-6 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-semibold text-white">{partner.name}</span>
                  <div className="flex items-center gap-0.5 ml-1">
                    <span className={`w-0.5 rounded-full bg-emerald-400 transition-all ${partnerTalking ? 'h-3' : 'h-1.5'}`} />
                    <span className={`w-0.5 rounded-full bg-emerald-400 transition-all ${partnerTalking ? 'h-4' : 'h-2'}`} />
                    <span className={`w-0.5 rounded-full bg-emerald-400 transition-all ${partnerTalking ? 'h-2' : 'h-1'}`} />
                  </div>
                </div>

                {/* Live Stream Telemetry Pill with Connection Strength & Low-Bandwidth Indicator */}
                <button
                  onClick={() => setShowNetworkPopover(true)}
                  className={`absolute top-16 left-4 flex items-center gap-2 backdrop-blur-md px-3 py-1.5 rounded-full text-[11px] border transition-all shadow-lg ${
                    connectionQuality === 'poor'
                      ? 'bg-amber-950/80 border-amber-500/60 text-amber-200 ring-1 ring-amber-500/40'
                      : 'bg-black/45 border-white/10 text-white/90 hover:bg-black/60'
                  }`}
                  title="Click to view network diagnostics"
                >
                  {connectionQuality === 'poor' ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                      <span className="font-mono text-amber-300 font-bold">Low Bandwidth (Audio Mode)</span>
                    </>
                  ) : (
                    <>
                      <SignalBars
                        bars={
                          connectionQuality === 'excellent' ? 4 : connectionQuality === 'good' ? 3 : 2
                        }
                      />
                      <span className="font-mono">
                        {connectionQuality === 'good' ? '720p HD' : connectionQuality === 'fair' ? '480p SD' : '1080p HD'}
                      </span>
                    </>
                  )}
                  <span className="text-white/30">·</span>
                  <span className="font-mono text-[#7af7e8]">{formatTimer(activeCall.durationSeconds)}</span>
                </button>

                {/* Low-Bandwidth Video Notification Tag */}
                {connectionQuality === 'poor' && (
                  <div className="absolute top-28 left-1/2 -translate-x-1/2 bg-black/75 backdrop-blur-md px-3.5 py-1 rounded-full border border-amber-500/50 text-amber-300 text-[11px] flex items-center gap-1.5 pointer-events-none shadow-lg animate-pulse">
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Low Bandwidth · Remote video paused to preserve voice</span>
                  </div>
                )}
              </div>
            </div>

            {/* Picture-in-Picture (PiP) Local Self-View Stream */}
            <div
              onClick={() => {
                setPipPosition(prev =>
                  prev === 'top-right' ? 'bottom-right' : prev === 'bottom-right' ? 'top-left' : 'top-right'
                );
              }}
              className={`absolute z-30 w-28 h-40 sm:w-32 sm:h-44 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 bg-zinc-900 cursor-pointer transition-all duration-300 ${
                pipPosition === 'top-right'
                  ? 'top-16 right-4'
                  : pipPosition === 'bottom-right'
                  ? 'bottom-28 right-4'
                  : 'top-16 left-4'
              } ${activeCall.isBlurBackground ? 'backdrop-blur-xl' : ''}`}
              title="Tap to move self-preview"
            >
              {activeCall.isVideoOff ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900 text-white/60 p-2 text-center">
                  <VideoOff className="w-6 h-6 mb-1 text-red-400" />
                  <span className="text-[10px]">Camera Off</span>
                </div>
              ) : hasCameraPermission ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    activeCall.facingMode === 'user' ? 'scale-x-[-1]' : ''
                  } ${activeCall.isBlurBackground ? 'filter blur-[1px]' : ''}`}
                />
              ) : (
                /* Fallback preview when camera is simulated in restricted sandbox */
                <div className="relative w-full h-full bg-zinc-800">
                  <img
                    src={currentUser.verification_selfie_url}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${activeCall.isBlurBackground ? 'filter blur-[2px]' : ''}`}
                  />
                  <div className="absolute inset-0 bg-black/20 flex flex-col items-center justify-between p-1.5">
                    <span className="text-[9px] bg-black/60 px-1.5 py-0.5 rounded-full text-white/80">You</span>
                    <span className="text-[8px] bg-[#008379]/80 px-1 py-0.5 rounded text-white font-mono">Live</span>
                  </div>
                </div>
              )}

              {/* Mute indicator on PiP */}
              {activeCall.isMuted && (
                <div className="absolute top-1.5 right-1.5 bg-red-600 p-1 rounded-full shadow">
                  <MicOff className="w-2.5 h-2.5 text-white" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* CONNECTED STATE: VOICE CALL */}
        {/* ------------------------------------------------ */}
        {activeCall.status === 'connected' && !isVideo && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center space-y-6">
            {/* Visualizer Circle */}
            <div className="relative flex items-center justify-center">
              <div
                className={`absolute rounded-full bg-[#008379]/20 transition-all duration-300 ${
                  partnerTalking ? 'w-52 h-52 animate-ping' : 'w-44 h-44'
                }`}
              />
              <div
                className={`absolute rounded-full bg-[#008379]/30 transition-all duration-300 ${
                  partnerTalking ? 'w-44 h-44 animate-pulse' : 'w-36 h-36'
                }`}
              />
              <img
                src={partner.verification_selfie_url}
                alt={partner.name}
                className="relative w-36 h-36 rounded-full object-cover shadow-2xl border-4 border-[#008379]"
              />
              <div className="absolute bottom-1 right-1 bg-[#008379] p-1.5 rounded-full border-2 border-[#0f131a]">
                <BadgeCheck className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white">{partner.name}</h2>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-mono text-[#7af7e8]">
                  <span className="w-2 h-2 rounded-full bg-[#008379] animate-pulse" />
                  <span>{formatTimer(activeCall.durationSeconds)}</span>
                </div>

                {/* Connection Strength Indicator in Voice View */}
                <button
                  onClick={() => setShowNetworkPopover(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                    connectionQuality === 'poor'
                      ? 'bg-amber-950/80 text-amber-200 border-amber-500/60 ring-1 ring-amber-500/40'
                      : 'bg-white/10 text-zinc-300 border-white/10 hover:bg-white/20'
                  }`}
                  title="View connection telemetry"
                >
                  {connectionQuality === 'poor' ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                      <span className="text-amber-300 font-bold">Low Bandwidth</span>
                      <SignalBars bars={1} isLowBandwidth />
                    </>
                  ) : (
                    <>
                      <SignalBars
                        bars={
                          connectionQuality === 'excellent' ? 4 : connectionQuality === 'good' ? 3 : 2
                        }
                      />
                      <span className="font-mono text-[11px]">{latencyMs}ms</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-white/60">
                Encrypted Audio Call · {partnerLocation}
              </p>
            </div>

            {/* Dynamic Audio Wave Simulation */}
            <div className="flex items-center justify-center gap-1.5 h-12 px-6">
              {[0.4, 0.8, 1.2, 0.7, 1.4, 0.9, 0.5, 1.1, 0.6, 0.3].map((heightScale, i) => (
                <span
                  key={i}
                  style={{
                    height: partnerTalking ? `${Math.max(8, heightScale * 30)}px` : '6px',
                  }}
                  className="w-1.5 rounded-full bg-gradient-to-t from-[#008379] to-[#7af7e8] transition-all duration-200"
                />
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* BOTTOM CALL CONTROLS DOCK */}
        {/* ------------------------------------------------ */}
        <footer className="relative z-30 pb-safe px-6 pb-6 pt-4 bg-gradient-to-t from-[#0f131a] via-[#0f131a]/80 to-transparent">
          <div className="max-w-md mx-auto flex items-center justify-center gap-4">
            {/* Mic Toggle */}
            <button
              onClick={toggleCallMute}
              className={`p-3.5 rounded-full transition-transform active:scale-95 shadow-lg ${
                activeCall.isMuted
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-white/15 text-white hover:bg-white/25 backdrop-blur-md'
              }`}
              title={activeCall.isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            >
              {activeCall.isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Switch between Audio & Video mid-call */}
            {!isVideo && activeCall.status === 'connected' && (
              <button
                onClick={() => switchCallType('video')}
                className="p-3.5 rounded-full bg-[#008379] text-white hover:bg-[#00685f] transition-transform active:scale-95 shadow-lg"
                title="Switch to Video Call"
                aria-label="Switch to Video Call"
              >
                <Video className="w-5 h-5" />
              </button>
            )}

            {/* Video-Specific Controls: Camera Off, Flip Camera, Blur, Switch to Audio */}
            {isVideo && activeCall.status === 'connected' && (
              <>
                <button
                  onClick={toggleCallVideo}
                  className={`p-3.5 rounded-full transition-transform active:scale-95 shadow-lg ${
                    activeCall.isVideoOff
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-white/15 text-white hover:bg-white/25 backdrop-blur-md'
                  }`}
                  title={activeCall.isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
                >
                  {activeCall.isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>

                <button
                  onClick={flipCamera}
                  className="p-3.5 rounded-full bg-white/15 text-white hover:bg-white/25 backdrop-blur-md transition-transform active:scale-95 shadow-lg"
                  title="Switch Front/Back Camera"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>

                <button
                  onClick={toggleCallBlur}
                  className={`p-3.5 rounded-full transition-transform active:scale-95 shadow-lg ${
                    activeCall.isBlurBackground
                      ? 'bg-[#008379] text-white hover:bg-[#00685f]'
                      : 'bg-white/15 text-white hover:bg-white/25 backdrop-blur-md'
                  }`}
                  title="Portrait Background Blur"
                >
                  <Sparkles className="w-5 h-5" />
                </button>

                <button
                  onClick={() => switchCallType('audio')}
                  className="p-3.5 rounded-full bg-white/15 text-white hover:bg-white/25 backdrop-blur-md transition-transform active:scale-95 shadow-lg"
                  title="Switch to Audio-Only Call"
                  aria-label="Switch to Audio-Only Call"
                >
                  <Phone className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Speakerphone Toggle */}
            <button
              onClick={toggleCallSpeaker}
              className={`p-3.5 rounded-full transition-transform active:scale-95 shadow-lg ${
                activeCall.isSpeakerOn
                  ? 'bg-white/20 text-[#7af7e8] hover:bg-white/30 backdrop-blur-md'
                  : 'bg-white/10 text-white/70 hover:bg-white/20 backdrop-blur-md'
              }`}
              title={activeCall.isSpeakerOn ? 'Speakerphone Active' : 'Earpiece Mode'}
            >
              {activeCall.isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>

            {/* END CALL BUTTON */}
            <button
              onClick={() => endCall()}
              className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-xl transition-transform active:scale-90 animate-in zoom-in-50"
              title="Hang Up"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </footer>
      </div>

      {/* Network Diagnostics & Bandwidth Quality Modal */}
      {showNetworkPopover && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#171c25] border border-white/15 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl text-white">
            {/* Header */}
            <div className="p-4 px-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl border ${
                    connectionQuality === 'poor'
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-[#008379]/20 border-[#008379]/40 text-[#7af7e8]'
                  }`}
                >
                  {connectionQuality === 'poor' ? (
                    <WifiOff className="w-4 h-4 animate-pulse" />
                  ) : (
                    <Wifi className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Stream & Network Quality</h3>
                  <p className="text-[11px] text-zinc-400">WebRTC end-to-end media telemetry</p>
                </div>
              </div>
              <button
                onClick={() => setShowNetworkPopover(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              {/* Status Card */}
              <div
                className={`p-3 rounded-2xl border flex items-center justify-between ${
                  connectionQuality === 'poor'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : 'bg-white/5 border-white/10 text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <SignalBars
                    bars={
                      connectionQuality === 'excellent'
                        ? 4
                        : connectionQuality === 'good'
                        ? 3
                        : connectionQuality === 'fair'
                        ? 2
                        : 1
                    }
                    isLowBandwidth={connectionQuality === 'poor'}
                  />
                  <div>
                    <p className="text-xs font-bold">
                      {connectionQuality === 'excellent' && 'Excellent Connection'}
                      {connectionQuality === 'good' && 'Good Connection'}
                      {connectionQuality === 'fair' && 'Fair Connection'}
                      {connectionQuality === 'poor' && 'Low Bandwidth (Warning)'}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {connectionQuality === 'poor'
                        ? 'Audio prioritized; video streams throttled'
                        : 'Low latency, zero packet loss'}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border font-mono ${
                    connectionQuality === 'poor'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {connectionQuality === 'poor' ? 'Degraded' : 'Optimal'}
                </span>
              </div>

              {/* Telemetry Metric Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono">
                    RTT Latency
                  </span>
                  <p className="text-sm font-bold font-mono text-white">{latencyMs} ms</p>
                  <span className="text-[9px] text-zinc-400">
                    {latencyMs < 50 ? 'Optimal' : latencyMs < 120 ? 'Good' : 'High Delay'}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono">
                    Bitrate
                  </span>
                  <p className="text-sm font-bold font-mono text-white">
                    {connectionQuality === 'excellent'
                      ? '1.9 Mbps'
                      : connectionQuality === 'good'
                      ? '1.2 Mbps'
                      : connectionQuality === 'fair'
                      ? '580 kbps'
                      : '115 kbps'}
                  </p>
                  <span className="text-[9px] text-zinc-400">
                    {connectionQuality === 'poor' ? 'Audio-only priority' : 'HD Video + Voice'}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono">
                    Packet Loss
                  </span>
                  <p
                    className={`text-sm font-bold font-mono ${
                      connectionQuality === 'poor' ? 'text-amber-400' : 'text-white'
                    }`}
                  >
                    {connectionQuality === 'excellent'
                      ? '0.0%'
                      : connectionQuality === 'good'
                      ? '0.2%'
                      : connectionQuality === 'fair'
                      ? '2.1%'
                      : '8.4%'}
                  </p>
                  <span className="text-[9px] text-zinc-400">
                    {connectionQuality === 'poor' ? 'FEC Active' : 'Stable'}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono">
                    Audio Codec
                  </span>
                  <p className="text-xs font-bold font-mono text-white">Opus E2EE</p>
                  <span className="text-[9px] text-zinc-400">
                    {connectionQuality === 'poor' ? '16 kHz narrow' : '48 kHz fullband'}
                  </span>
                </div>
              </div>

              {/* Interactive Simulation Controls */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-300">Simulate Network Quality:</span>
                  <span className="text-[10px] text-zinc-400 font-mono">Test Warning UI</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => {
                      setConnectionQuality('excellent');
                      showToast('Switched to Excellent Connection (HD 1080p)');
                    }}
                    className={`p-2 rounded-xl text-left border transition-all text-xs ${
                      connectionQuality === 'excellent'
                        ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200 ring-1 ring-emerald-500/40'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>Excellent</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">4 Bars · 1080p</span>
                  </button>

                  <button
                    onClick={() => {
                      setConnectionQuality('good');
                      showToast('Switched to Good Connection (720p)');
                    }}
                    className={`p-2 rounded-xl text-left border transition-all text-xs ${
                      connectionQuality === 'good'
                        ? 'bg-lime-500/20 border-lime-500/60 text-lime-200 ring-1 ring-lime-500/40'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-lime-400" />
                      <span>Good</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">3 Bars · 720p</span>
                  </button>

                  <button
                    onClick={() => {
                      setConnectionQuality('fair');
                      showToast('Switched to Fair Connection (480p)');
                    }}
                    className={`p-2 rounded-xl text-left border transition-all text-xs ${
                      connectionQuality === 'fair'
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 ring-1 ring-amber-500/40'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span>Fair</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">2 Bars · 480p</span>
                  </button>

                  <button
                    onClick={() => {
                      setConnectionQuality('poor');
                      setIsWarningDismissed(false);
                      showToast('⚠️ Simulated Low Bandwidth Warning');
                    }}
                    className={`p-2 rounded-xl text-left border transition-all text-xs ${
                      connectionQuality === 'poor'
                        ? 'bg-red-500/25 border-red-500/60 text-red-200 ring-1 ring-red-500/50'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3 h-3 text-red-400 animate-pulse" />
                      <span>Low Bandwidth</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">1 Bar · Warning Active</span>
                  </button>
                </div>
              </div>

              {/* Call Waiting Simulation */}
              {secondaryCaller && (
                <div className="pt-2 border-t border-white/10">
                  <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2 font-mono">
                    Incoming Call Waiting Test
                  </span>
                  <button
                    onClick={() => {
                      setShowNetworkPopover(false);
                      triggerIncomingCall(secondaryCaller, 'video');
                      showToast(`Triggered incoming call from ${secondaryCaller.name}`);
                    }}
                    className="w-full p-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 flex items-center justify-between text-xs font-semibold transition-all group"
                  >
                    <div className="flex items-center gap-2">
                      <PhoneIncoming className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                      <span>Simulate Call from {secondaryCaller.name}</span>
                    </div>
                    <span className="text-[10px] bg-amber-500/30 text-amber-200 px-2 py-0.5 rounded font-mono font-bold">
                      Test Overlay
                    </span>
                  </button>
                </div>
              )}

              {/* Close Button */}
              <button
                onClick={() => setShowNetworkPopover(false)}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors"
              >
                Close Diagnostics
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safety Report Modal triggered from inside the call */}
      {showReportModal && (
        <ReportModal
          targetUser={partner}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </>
  );
};
