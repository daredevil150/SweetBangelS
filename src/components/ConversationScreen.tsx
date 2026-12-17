import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  Shield,
  Phone,
  Video,
  PhoneCall,
  Calendar,
  Send,
  Camera,
  Check,
  CheckCheck,
  MapPin,
  Clock,
  ShieldAlert,
  Share2,
  BookOpen,
  X,
  BadgeCheck,
  Search,
  Mic,
  Play,
  Pause,
  Trash2,
  SmilePlus,
  UserMinus,
  Image as ImageIcon,
} from 'lucide-react';
import { ReportModal } from './ReportModal';

const QUICK_REACTIONS = ['❤️', '👍', '😂', '✨'];

const WAVEFORM_BARS = [35, 65, 90, 50, 80, 45, 95, 70, 55, 85, 40, 75, 60, 90, 50, 65, 45, 70];

export const ConversationScreen: React.FC = () => {
  const {
    selectedChatId,
    setSelectedChatId,
    setSelectedProfileId,
    chats,
    messages,
    users,
    profiles,
    currentUser,
    sendMessage,
    toggleMessageReaction,
    respondToPlan,
    unmatchChat,
    startCall,
    triggerIncomingCall,
    setActiveScreen,
    showToast,
    setTyping,
    isUserTyping,
    markMessagesAsRead,
    simulateRecipientRead,
    emergencyContact,
  } = useApp();

  const [inputMessage, setInputMessage] = useState('');
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [showSafetySheet, setShowSafetySheet] = useState(false);
  const [confirmUnmatch, setConfirmUnmatch] = useState(false);
  const [showPlanCreator, setShowPlanCreator] = useState(false);
  const [planVenue, setPlanVenue] = useState('Caffe Reggio & Mercer Books');
  const [planTime, setPlanTime] = useState('Thursday · 5:30 PM');
  const [showReportModal, setShowReportModal] = useState(false);

  // In-chat search state
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Reaction picker state (message ID currently open)
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);

  // Voice note recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingSecondsRef = useRef(0);

  // Voice note playback state
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const simPlayIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const userTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const myChats = chats.filter(
    c => c.is_active && (c.user_a_id === currentUser.id || c.user_b_id === currentUser.id)
  );
  const chat = myChats.find(c => c.id === selectedChatId) || myChats[0];
  if (!chat) {
    return (
      <div className="max-w-md mx-auto p-8 text-center space-y-3">
        <p className="text-sm font-bold text-[#171c25]">No active conversation selected</p>
        <p className="text-xs text-[#5b403f]">
          Choose a conversation from Messages or accept a request to start chatting.
        </p>
        <button
          type="button"
          onClick={() => setActiveScreen('requests')}
          className="px-4 py-2 rounded-full bg-[#b81029] text-white text-xs font-bold"
        >
          Go to Messages
        </button>
      </div>
    );
  }

  const partnerId = chat.user_a_id === currentUser.id ? chat.user_b_id : chat.user_a_id;
  const partner = users.find(u => u.id === partnerId) || users[0];
  const partnerProfile = profiles[partner.id];

  const allChatMessages = messages.filter(m => m.chat_id === chat.id);
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const chatMessages = normalizedSearch
    ? allChatMessages.filter(m => {
        const bodyMatch = m.body.toLowerCase().includes(normalizedSearch);
        const planVenue = (m.proposed_plan?.venue || m.proposed_plan?.title || '').toLowerCase();
        const venueMatch = planVenue.includes(normalizedSearch);
        const mediaMatch =
          (m.image_url && 'photo image picture'.includes(normalizedSearch)) ||
          (m.audio_note && 'voice audio note'.includes(normalizedSearch));
        return bodyMatch || venueMatch || mediaMatch;
      })
    : allChatMessages;

  const isPartnerTyping = isUserTyping(chat.id, partner.id);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!normalizedSearch) {
      scrollToBottom();
    }
  }, [allChatMessages.length, isPartnerTyping, normalizedSearch]);

  // Mark incoming messages as read when viewing conversation
  useEffect(() => {
    markMessagesAsRead(chat.id, currentUser.id);
  }, [chat.id, allChatMessages.length]);

  // Clean up typing, recording, and playback on unmount or chat switch
  useEffect(() => {
    return () => {
      if (userTypingTimerRef.current) clearTimeout(userTypingTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (simPlayIntervalRef.current) clearInterval(simPlayIntervalRef.current);
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach(t => t.stop());
      }
      setTyping(chat.id, false);
    };
  }, [chat.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputMessage(val);

    if (val.trim()) {
      setTyping(chat.id, true);

      if (userTypingTimerRef.current) {
        clearTimeout(userTypingTimerRef.current);
      }
      userTypingTimerRef.current = setTimeout(() => {
        setTyping(chat.id, false);
      }, 2500);
    } else {
      if (userTypingTimerRef.current) {
        clearTimeout(userTypingTimerRef.current);
      }
      setTyping(chat.id, false);
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputMessage.trim();
    if (!trimmed && !pendingPhotoUrl) return;

    if (userTypingTimerRef.current) {
      clearTimeout(userTypingTimerRef.current);
    }
    setTyping(chat.id, false);

    if (pendingPhotoUrl) {
      sendMessage(chat.id, trimmed || 'Shared a photo', undefined, {
        image_url: pendingPhotoUrl,
      });
      setPendingPhotoUrl(null);
      setInputMessage('');
    } else {
      sendMessage(chat.id, trimmed);
      setInputMessage('');
    }
  };

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const startVoiceRecording = async () => {
    if (isRecording) return;
    setIsRecording(true);
    setRecordingSeconds(0);
    recordingSecondsRef.current = 0;
    recordedChunksRef.current = [];

    recordingTimerRef.current = setInterval(() => {
      recordingSecondsRef.current += 1;
      setRecordingSeconds(recordingSecondsRef.current);
    }, 1000);

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordingStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = evt => {
          if (evt.data.size > 0) recordedChunksRef.current.push(evt.data);
        };
        recorder.start();
      }
    } catch {
      // Fallback to timed recording when mic permissions are unavailable in preview sandbox
      mediaRecorderRef.current = null;
    }
  };

  const cleanupRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach(t => t.stop());
      recordingStreamRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    cleanupRecording();
  };

  const sendVoiceRecording = () => {
    const durationSeconds = Math.max(1, recordingSecondsRef.current);
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          sendMessage(chat.id, 'Voice note', undefined, {
            audio_note: { url: dataUrl, durationSeconds },
          });
        };
        reader.readAsDataURL(blob);
        mediaRecorderRef.current = null;
        recordedChunksRef.current = [];
      };
      recorder.stop();
      cleanupRecording();
    } else {
      cleanupRecording();
      sendMessage(chat.id, 'Voice note', undefined, {
        audio_note: { durationSeconds },
      });
    }
  };

  const stopAudioPlayback = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (simPlayIntervalRef.current) {
      clearInterval(simPlayIntervalRef.current);
      simPlayIntervalRef.current = null;
    }
    setPlayingAudioId(null);
    setPlaybackProgress(0);
  };

  const togglePlayVoiceNote = (msgId: string, audioNote: { url?: string; durationSeconds: number }) => {
    if (playingAudioId === msgId) {
      stopAudioPlayback();
      return;
    }

    stopAudioPlayback();
    setPlayingAudioId(msgId);
    setPlaybackProgress(0);

    if (audioNote.url) {
      const audio = new Audio(audioNote.url);
      audioElRef.current = audio;
      audio.ontimeupdate = () => {
        const dur = audio.duration && isFinite(audio.duration) ? audio.duration : audioNote.durationSeconds;
        if (dur > 0) setPlaybackProgress(Math.min(1, audio.currentTime / dur));
      };
      audio.onended = () => stopAudioPlayback();
      audio.play().catch(() => {
        // Fallback to simulated progress if browser blocks playback
        startSimulatedPlayback(audioNote.durationSeconds);
      });
    } else {
      startSimulatedPlayback(audioNote.durationSeconds);
    }
  };

  const startSimulatedPlayback = (durationSeconds: number) => {
    const totalMs = Math.max(1500, durationSeconds * 1000);
    const start = Date.now();
    simPlayIntervalRef.current = setInterval(() => {
      const pct = (Date.now() - start) / totalMs;
      if (pct >= 1) {
        stopAudioPlayback();
      } else {
        setPlaybackProgress(pct);
      }
    }, 80);
  };

  const handleSendPlan = () => {
    if (!planVenue.trim() || !planTime.trim()) {
      showToast('Please enter a venue and time.');
      return;
    }
    if (userTypingTimerRef.current) {
      clearTimeout(userTypingTimerRef.current);
    }
    setTyping(chat.id, false);
    sendMessage(chat.id, `Proposed an in-person meeting at ${planVenue.trim()}`, {
      venue: planVenue.trim(),
      neighborhood: partnerProfile?.location?.neighborhood || 'Downtown',
      date_time: planTime.trim(),
      status: 'proposed',
    });
    setShowPlanCreator(false);
    showToast('Meeting plan shared in conversation!');
  };

  const partnerAvatar =
    partner.verification_selfie_url ||
    partnerProfile?.photos?.[0] ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100';

  return (
    <div className="flex flex-col h-screen max-w-3xl mx-auto bg-[#f9f9ff] md:border-x md:border-[#dee2f0]/80">
      {/* Hidden File Input for Photo Sharing */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileChange}
        className="hidden"
      />

      {/* Top Header */}
      <header className="pt-safe z-30 bg-[#f9f9ff]/95 backdrop-blur-md border-b border-[#dee2f0]/70 shrink-0">
        <div className="h-16 px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              onClick={() => {
                setSelectedChatId(null);
                setActiveScreen('requests');
              }}
              className="min-w-[40px] min-h-[40px] rounded-full hover:bg-[#e4e8f6] text-[#171c25] flex items-center justify-center shrink-0"
              aria-label="Back to messages"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {/* Clickable Partner Profile Trigger */}
            <button
              type="button"
              onClick={() => setSelectedProfileId(partner.id)}
              className="flex items-center gap-2.5 min-w-0 text-left group rounded-xl py-1 pr-2 hover:bg-[#f0f3ff] transition-colors"
              title={`View ${partner.name}'s profile`}
            >
              <div className="relative shrink-0">
                <img
                  src={partnerAvatar}
                  alt={partner.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover shadow-xs border border-white"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#008379] border-2 border-white"></span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-[#171c25] truncate group-hover:text-[#b81029] transition-colors">
                    {partner.name}
                  </span>
                  {partner.is_verified && (
                    <BadgeCheck className="w-3.5 h-3.5 text-[#008379] stroke-[2.5] shrink-0" />
                  )}
                </div>
                {isPartnerTyping ? (
                  <div className="text-[11px] text-[#008379] font-bold flex items-center gap-1">
                    <span>typing</span>
                    <span className="inline-flex items-center gap-0.5">
                      <span
                        className="w-1 h-1 rounded-full bg-[#008379] animate-bounce"
                        style={{ animationDelay: '0ms' }}
                      />
                      <span
                        className="w-1 h-1 rounded-full bg-[#008379] animate-bounce"
                        style={{ animationDelay: '150ms' }}
                      />
                      <span
                        className="w-1 h-1 rounded-full bg-[#008379] animate-bounce"
                        style={{ animationDelay: '300ms' }}
                      />
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#5b403f] font-medium truncate">
                    {partnerProfile?.location?.neighborhood || 'Active now'}
                  </div>
                )}
              </div>
            </button>
          </div>

          {/* Right Action Icons: Search, Audio Call, Video Call, Safety */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowSearch(prev => !prev);
                if (showSearch) setSearchQuery('');
              }}
              className={`min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center transition-colors ${
                showSearch
                  ? 'bg-[#171c25] text-white'
                  : 'bg-[#f0f3ff] text-[#5b403f] hover:bg-[#e4e8f6]'
              }`}
              title="Search conversation"
              aria-label="Search conversation"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => startCall(partner, 'audio', chat.id)}
              className="min-w-[38px] min-h-[38px] rounded-full bg-[#eef7f6] hover:bg-[#d8efec] text-[#008379] flex items-center justify-center transition-colors active:scale-95"
              title="Start Audio Call"
              aria-label="Start Audio Call"
            >
              <Phone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => startCall(partner, 'video', chat.id)}
              className="min-w-[38px] min-h-[38px] rounded-full bg-[#b81029] hover:bg-[#9c0d23] text-white flex items-center justify-center transition-colors active:scale-95 shadow-xs"
              title="Start Video Call"
              aria-label="Start Video Call"
            >
              <Video className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmUnmatch(false);
                setShowSafetySheet(true);
              }}
              className="min-w-[38px] min-h-[38px] rounded-full bg-[#f0f3ff] text-[#5b403f] hover:bg-[#e4e8f6] flex items-center justify-center transition-colors"
              title="Safety Shield & Conversation Options"
              aria-label="Safety Shield"
            >
              <Shield className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible In-Chat Search Bar */}
        {showSearch && (
          <div className="px-4 pb-2.5 flex items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#5b403f] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search messages, plans, photos, voice notes..."
                autoFocus
                className="w-full bg-white border border-[#dee2f0] rounded-full pl-8 pr-8 py-1.5 text-xs text-[#171c25] focus:outline-none focus:ring-2 focus:ring-[#b81029]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5b403f] hover:text-[#171c25]"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {normalizedSearch && (
              <span className="text-[11px] font-bold text-[#5b403f] shrink-0">
                {chatMessages.length} found
              </span>
            )}
          </div>
        )}
      </header>

      {/* Messages Scrollable Stream */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
        onClick={() => {
          if (reactionPickerMsgId) setReactionPickerMsgId(null);
        }}
      >
        {/* Quiet System Caption */}
        <div className="flex justify-center">
          <span className="text-[11px] font-medium text-[#5b403f] text-center">
            Accepted connection · Direct messaging, audio, and video calls unlocked
          </span>
        </div>

        {normalizedSearch && chatMessages.length === 0 && (
          <div className="bg-white rounded-2xl p-6 text-center border border-[#dee2f0] space-y-1">
            <p className="text-xs font-bold text-[#171c25]">No messages match &ldquo;{searchQuery}&rdquo;</p>
            <p className="text-[11px] text-[#5b403f]">Try a different keyword or clear the search bar.</p>
          </div>
        )}

        {/* Messages List */}
        {chatMessages.map(m => {
          const isMe = m.sender_id === currentUser.id;
          const reactionEntries = (
            Object.entries(m.reactions || {}) as [string, string[]][]
          ).filter(([, uids]) => uids.length > 0);
          const isPlayingThis = playingAudioId === m.id;

          return (
            <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}>
              {/* Proposed plan card if attached to message */}
              {m.proposed_plan && (
                <div className="w-72 bg-white rounded-2xl p-3.5 shadow-sm border border-[#dee2f0] space-y-2 mb-1">
                  {(() => {
                    const plan = m.proposed_plan!;
                    const planStatus = plan.status || 'proposed';
                    const planVenue = plan.venue || plan.title || 'Meetup Venue';
                    const planTime = plan.date_time || plan.time || 'Time TBD';

                    return (
                      <>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#b81029] uppercase tracking-wider flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Meetup Plan
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] capitalize ${
                              planStatus === 'accepted'
                                ? 'bg-[#7af7e8]/40 text-[#005049]'
                                : planStatus === 'declined'
                                ? 'bg-[#ffdad6] text-[#93000a]'
                                : 'bg-[#e9eefc] text-[#171c25]'
                            }`}
                          >
                            {planStatus === 'accepted' ? 'Confirmed' : planStatus}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-[#171c25]">{planVenue}</h4>
                          <div className="text-[11px] text-[#5b403f] flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-[#b81029]" />
                            <span>{plan.neighborhood}</span>
                          </div>
                          <div className="text-[11px] text-[#00685f] font-semibold flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>{planTime}</span>
                          </div>
                        </div>

                        {planStatus === 'proposed' && (
                          <div className="flex gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => respondToPlan(m.id, 'accepted')}
                              className="flex-1 py-2 bg-[#008379] hover:bg-[#00685f] text-white text-[11px] font-bold rounded-lg text-center transition-colors"
                            >
                              Accept Plan
                            </button>
                            <button
                              type="button"
                              onClick={() => respondToPlan(m.id, 'declined')}
                              className="flex-1 py-2 bg-[#f0f3ff] hover:bg-[#e4e8f6] text-[#171c25] text-[11px] font-semibold rounded-lg text-center transition-colors"
                            >
                              Decline
                            </button>
                          </div>
                        )}

                        {planStatus === 'accepted' && (
                          <div className="text-[11px] font-semibold text-[#00685f] bg-[#eef7f6] rounded-lg px-2.5 py-1.5">
                            Confirmed · Ready for your In-Person Safety Toolkit
                          </div>
                        )}

                        {planStatus === 'declined' && (
                          <button
                            type="button"
                            onClick={() => setShowPlanCreator(true)}
                            className="w-full py-1.5 bg-[#f0f3ff] hover:bg-[#e4e8f6] text-[#171c25] text-[11px] font-semibold rounded-lg text-center"
                          >
                            Propose Another Time
                          </button>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}

              {/* Call Event Bubble */}
              {m.call_event && (
                <div className="w-68 bg-white rounded-2xl p-3 shadow-xs border border-[#dee2f0] flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        m.call_event.status === 'completed'
                          ? 'bg-emerald-100 text-[#00685f]'
                          : m.call_event.status === 'missed'
                          ? 'bg-red-100 text-red-600'
                          : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {m.call_event.type === 'video' ? (
                        <Video className="w-4 h-4" />
                      ) : (
                        <Phone className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#171c25] truncate">
                        {m.call_event.type === 'video' ? 'Video Call' : 'Audio Call'}
                      </p>
                      <p className="text-[10px] text-[#5b403f]">
                        {m.call_event.status === 'completed' && m.call_event.durationSeconds
                          ? `${Math.floor(m.call_event.durationSeconds / 60)}m ${(
                              m.call_event.durationSeconds % 60
                            )
                              .toString()
                              .padStart(2, '0')}s duration`
                          : m.call_event.status === 'missed'
                          ? 'Missed call'
                          : 'Canceled call'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startCall(partner, m.call_event!.type, chat.id)}
                    className="px-2.5 py-1 rounded-full bg-[#f0f3ff] hover:bg-[#dee2f0] text-[#171c25] text-[10px] font-bold shrink-0 transition-colors"
                  >
                    Call Back
                  </button>
                </div>
              )}

              {/* Message Row (Bubble + Reaction Trigger) */}
              <div
                className={`relative flex items-center gap-1.5 max-w-[88%] ${
                  isMe ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Voice Note Bubble */}
                {m.audio_note ? (
                  <div
                    className={`w-60 px-3 py-2.5 rounded-2xl shadow-xs flex items-center gap-2.5 ${
                      isMe
                        ? 'bg-[#b81029] text-white rounded-br-xs'
                        : 'bg-white text-[#171c25] rounded-bl-xs border border-[#dee2f0]/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => togglePlayVoiceNote(m.id, m.audio_note!)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                        isMe
                          ? 'bg-white/20 hover:bg-white/30 text-white'
                          : 'bg-[#eef7f6] hover:bg-[#d8efec] text-[#008379]'
                      }`}
                      aria-label={isPlayingThis ? 'Pause voice note' : 'Play voice note'}
                    >
                      {isPlayingThis ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-[2px] h-6">
                        {WAVEFORM_BARS.map((heightPct, idx) => {
                          const barProgress = idx / WAVEFORM_BARS.length;
                          const isLit = isPlayingThis && barProgress <= playbackProgress;
                          return (
                            <span
                              key={idx}
                              className={`flex-1 rounded-full transition-colors ${
                                isMe
                                  ? isLit
                                    ? 'bg-white'
                                    : 'bg-white/40'
                                  : isLit
                                  ? 'bg-[#008379]'
                                  : 'bg-[#dee2f0]'
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          );
                        })}
                      </div>
                      <div
                        className={`flex items-center justify-between text-[10px] font-semibold ${
                          isMe ? 'text-white/85' : 'text-[#5b403f]'
                        }`}
                      >
                        <span>Voice note</span>
                        <span className="font-mono">
                          {formatDuration(
                            isPlayingThis
                              ? Math.ceil(m.audio_note.durationSeconds * playbackProgress)
                              : m.audio_note.durationSeconds
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Text and/or Photo Bubble */
                  <div
                    className={`rounded-2xl text-xs leading-relaxed shadow-xs overflow-hidden ${
                      m.image_url ? 'p-1.5 max-w-[240px]' : 'px-4 py-2.5'
                    } ${
                      isMe
                        ? 'bg-[#b81029] text-white rounded-br-xs'
                        : 'bg-white text-[#171c25] rounded-bl-xs border border-[#dee2f0]/80'
                    }`}
                  >
                    {m.image_url && (
                      <button
                        type="button"
                        onClick={() => setLightboxImageUrl(m.image_url!)}
                        className="block w-full rounded-xl overflow-hidden bg-black/10 focus:outline-none"
                        title="Tap to view full image"
                      >
                        <img
                          src={m.image_url}
                          alt="Shared in conversation"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-60 object-cover hover:opacity-95 transition-opacity"
                        />
                      </button>
                    )}
                    {(!m.image_url || (m.body && m.body !== 'Shared a photo')) && (
                      <div className={m.image_url ? 'px-2 pt-2 pb-1' : ''}>{m.body}</div>
                    )}
                  </div>
                )}

                {/* Reaction Picker Trigger */}
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setReactionPickerMsgId(prev => (prev === m.id ? null : m.id));
                  }}
                  className="p-1.5 rounded-full text-[#8c919d] hover:text-[#171c25] hover:bg-[#e4e8f6] transition-colors shrink-0"
                  title="React to message"
                  aria-label="React to message"
                >
                  <SmilePlus className="w-3.5 h-3.5" />
                </button>

                {/* Reaction Quick Picker Popover */}
                {reactionPickerMsgId === m.id && (
                  <div
                    onClick={e => e.stopPropagation()}
                    className={`absolute -top-10 z-20 bg-white border border-[#dee2f0] rounded-full px-2 py-1 shadow-lg flex items-center gap-1 animate-in fade-in zoom-in-95 duration-150 ${
                      isMe ? 'right-0' : 'left-0'
                    }`}
                  >
                    {QUICK_REACTIONS.map(emoji => {
                      const active = m.reactions?.[emoji]?.includes(currentUser.id);
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            toggleMessageReaction(m.id, emoji);
                            setReactionPickerMsgId(null);
                          }}
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-sm transition-transform hover:scale-125 ${
                            active ? 'bg-[#ffdad8]' : 'hover:bg-[#f0f3ff]'
                          }`}
                        >
                          {emoji}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Active Reaction Chips */}
              {reactionEntries.length > 0 && (
                <div className={`flex flex-wrap gap-1 px-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                  {reactionEntries.map(([emoji, uids]) => {
                    const reactedByMe = uids.includes(currentUser.id);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => toggleMessageReaction(m.id, emoji)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors ${
                          reactedByMe
                            ? 'bg-[#ffdad8]/60 border-[#b81029]/40 text-[#92001c] font-bold'
                            : 'bg-white border-[#dee2f0] text-[#5b403f]'
                        }`}
                      >
                        <span>{emoji}</span>
                        {uids.length > 1 && <span className="text-[10px]">{uids.length}</span>}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Timestamp & Read Receipts */}
              <div className="flex items-center gap-1.5 text-[10px] text-[#5b403f] px-1 select-none">
                <span>{m.sent_at}</span>
                {isMe && (
                  <div
                    className="inline-flex items-center gap-1 cursor-pointer transition-colors"
                    title={
                      m.read_at
                        ? `Read by ${partner.name.split(' ')[0]} at ${m.read_at}`
                        : `Delivered to ${partner.name.split(' ')[0]} · Not yet viewed (click to simulate recipient read)`
                    }
                    onClick={() => {
                      if (!m.read_at) {
                        simulateRecipientRead(chat.id);
                        showToast(`${partner.name.split(' ')[0]} opened and viewed your message!`);
                      } else {
                        showToast(`Read by ${partner.name.split(' ')[0]} at ${m.read_at}`);
                      }
                    }}
                  >
                    {m.read_at ? (
                      <span className="flex items-center gap-0.5 text-[#008379] font-medium animate-in fade-in zoom-in-95 duration-200">
                        <CheckCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span className="text-[9.5px] font-semibold tracking-tight">Read</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5 text-[#8c919d] hover:text-[#5b403f]">
                        <Check className="w-3.5 h-3.5 stroke-[2.2]" />
                        <span className="text-[9.5px] tracking-tight">Delivered</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Real-time Typing Bubble in Message Stream */}
        {isPartnerTyping && !normalizedSearch && (
          <div className="flex items-end gap-2 pt-1 pb-1 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <img
              src={partnerAvatar}
              alt={partner.name}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover border border-white shadow-xs shrink-0 mb-0.5"
            />
            <div className="flex flex-col items-start gap-1">
              <div className="bg-white border border-[#dee2f0] rounded-2xl rounded-bl-xs px-3.5 py-2.5 shadow-xs flex items-center gap-1.5">
                <span className="sr-only">{partner.name} is typing</span>
                <div className="flex items-center gap-1 h-3 px-0.5">
                  <span
                    className="w-2 h-2 rounded-full bg-[#008379] animate-bounce"
                    style={{ animationDelay: '0ms', animationDuration: '900ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-[#008379] animate-bounce"
                    style={{ animationDelay: '180ms', animationDuration: '900ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-[#008379] animate-bounce"
                    style={{ animationDelay: '360ms', animationDuration: '900ms' }}
                  />
                </div>
              </div>
              <span className="text-[10px] font-semibold text-[#5b403f] pl-1 tracking-tight flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#008379] animate-pulse" />
                <span>{partner.name.split(' ')[0]} is typing...</span>
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Live Presence Bar */}
      {isPartnerTyping && (
        <div className="px-4 py-1.5 bg-[#eef7f6] border-t border-[#cce8e5] text-[#00685f] text-[11px] font-semibold flex items-center justify-between shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#008379] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#008379]"></span>
            </span>
            <span>{partner.name} is typing...</span>
          </div>
          <span className="text-[10px] text-[#008379]/70 font-mono tracking-wider uppercase">Live</span>
        </div>
      )}

      {/* Pending Photo Preview Tray */}
      {pendingPhotoUrl && (
        <div className="px-4 py-2 bg-white border-t border-[#dee2f0] flex items-center justify-between gap-3 shrink-0 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={pendingPhotoUrl}
              alt="Photo attachment preview"
              className="w-12 h-12 rounded-xl object-cover border border-[#dee2f0] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#171c25] flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-[#008379]" />
                <span>Photo ready to send</span>
              </div>
              <p className="text-[10px] text-[#5b403f] truncate">
                Add an optional caption or tap Send
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPendingPhotoUrl(null)}
            className="p-1.5 rounded-full bg-[#f0f3ff] text-[#5b403f] hover:text-[#171c25]"
            aria-label="Remove attached photo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer Input Bar */}
      <footer className="p-3 bg-[#f9f9ff] border-t border-[#dee2f0] shrink-0 pb-safe">
        {isRecording ? (
          /* Live Voice Note Recording Bar */
          <div className="flex items-center justify-between gap-2 bg-[#fff1f2] border border-[#ffdad8] rounded-full px-3 py-1.5 animate-in fade-in">
            <button
              type="button"
              onClick={cancelVoiceRecording}
              className="min-w-[38px] min-h-[38px] rounded-full bg-white text-[#5b403f] hover:text-[#ba1a1a] flex items-center justify-center shadow-xs"
              title="Cancel recording"
              aria-label="Cancel voice recording"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-bold text-[#b81029]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#b81029] animate-pulse" />
              <span>Recording voice note</span>
              <span className="font-mono text-[#171c25]">{formatDuration(recordingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={sendVoiceRecording}
              className="min-w-[38px] min-h-[38px] rounded-full bg-[#b81029] hover:bg-[#9c0d23] text-white flex items-center justify-center shadow-md active:scale-95"
              title="Send voice note"
              aria-label="Send voice note"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="flex items-center gap-2">
            {/* Quick Date Planner Trigger */}
            <button
              type="button"
              onClick={() => setShowPlanCreator(true)}
              className="min-w-[40px] min-h-[40px] rounded-full bg-white text-[#814e6f] hover:bg-[#f0f3ff] border border-[#dee2f0] shadow-xs flex items-center justify-center shrink-0"
              title="Propose Meetup Venue & Time"
              aria-label="Propose Meetup"
            >
              <Calendar className="w-4 h-4" />
            </button>

            {/* Real Photo Picker */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-w-[40px] min-h-[40px] rounded-full bg-white text-[#5b403f] hover:bg-[#f0f3ff] border border-[#dee2f0] shadow-xs flex items-center justify-center shrink-0"
              title="Share a photo"
              aria-label="Share a photo"
            >
              <Camera className="w-4 h-4" />
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputMessage}
              onChange={handleInputChange}
              placeholder={
                pendingPhotoUrl
                  ? 'Add a caption...'
                  : `Message ${partner.name.split(' ')[0]}...`
              }
              className="flex-1 bg-[#f0f3ff] rounded-full px-4 py-2.5 text-xs text-[#171c25] focus:outline-none focus:ring-2 focus:ring-[#b81029]/30 min-w-0"
            />

            {/* Voice Note or Send Button */}
            {inputMessage.trim() || pendingPhotoUrl ? (
              <button
                type="submit"
                className="min-w-[40px] min-h-[40px] rounded-full bg-[#b81029] text-white shadow-md active:scale-95 flex items-center justify-center shrink-0 transition-all"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={startVoiceRecording}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[#eef7f6] hover:bg-[#d8efec] text-[#008379] border border-[#cce8e5] flex items-center justify-center shrink-0 transition-all active:scale-95"
                title="Record voice note"
                aria-label="Record voice note"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </form>
        )}
      </footer>

      {/* Fullscreen Photo Lightbox */}
      {lightboxImageUrl && (
        <div
          onClick={() => setLightboxImageUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
            aria-label="Close photo"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImageUrl}
            alt="Full screen shared photo"
            referrerPolicy="no-referrer"
            onClick={e => e.stopPropagation()}
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Date Planner Modal */}
      {showPlanCreator && (
        <div
          onClick={() => setShowPlanCreator(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[#b81029] font-bold text-sm">
                <Calendar className="w-4 h-4" />
                <span>Propose an In-Person Meetup</span>
              </div>
              <button onClick={() => setShowPlanCreator(false)} className="p-1 rounded-full text-[#5b403f]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#5b403f]">Venue & Neighborhood</label>
              <input
                type="text"
                value={planVenue}
                onChange={e => setPlanVenue(e.target.value)}
                placeholder="e.g. Caffe Reggio, Greenwich Village"
                className="w-full bg-[#f0f3ff] rounded-xl px-3 py-2 text-xs text-[#171c25] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#5b403f]">Date & Time</label>
              <input
                type="text"
                value={planTime}
                onChange={e => setPlanTime(e.target.value)}
                placeholder="e.g. Thursday · 5:30 PM"
                className="w-full bg-[#f0f3ff] rounded-xl px-3 py-2 text-xs text-[#171c25] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSendPlan}
              className="w-full py-3 bg-[#b81029] text-white font-bold text-xs rounded-full shadow-md"
            >
              Share Plan in Conversation
            </button>
          </div>
        </div>
      )}

      {/* Safety Shield Drawer */}
      {showSafetySheet && (
        <div
          onClick={() => setShowSafetySheet(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in slide-in-from-bottom-5 duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#b81029]">
                <Shield className="w-5 h-5" />
                <h3 className="text-base font-bold text-[#171c25]">In-Chat Safety Suite</h3>
              </div>
              <button onClick={() => setShowSafetySheet(false)} className="p-1 rounded-full text-[#5b403f]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {/* Call Testing Controls inside Safety Suite */}
              <div className="p-3 rounded-2xl bg-white border border-[#dee2f0] space-y-2">
                <div className="text-xs font-bold text-[#171c25] flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-[#008379]" />
                  <span>Simulate Incoming Call</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                  <button
                    onClick={() => {
                      setShowSafetySheet(false);
                      triggerIncomingCall(partner, 'video', chat.id);
                    }}
                    className="py-2 px-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Incoming Video</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowSafetySheet(false);
                      triggerIncomingCall(partner, 'audio', chat.id);
                    }}
                    className="py-2 px-2.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    <span>Incoming Audio</span>
                  </button>
                </div>
              </div>

              <button
                onClick={() => {
                  showToast(
                    `Shared meetup & ${partner.name}'s details with ${emergencyContact.name} (${emergencyContact.phoneOrEmail}).`
                  );
                  setShowSafetySheet(false);
                }}
                className="w-full p-3 rounded-2xl bg-[#f0f3ff] hover:bg-[#e4e8f6] flex items-center gap-3 text-left transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-white text-[#008379] flex items-center justify-center shadow-xs shrink-0">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#171c25]">
                    Share Meeting with {emergencyContact.name}
                  </div>
                  <div className="text-[11px] text-[#5b403f]">
                    Sends date venue, time, and partner info to {emergencyContact.phoneOrEmail}
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  setActiveScreen('safety');
                  setShowSafetySheet(false);
                }}
                className="w-full p-3 rounded-2xl bg-[#f0f3ff] hover:bg-[#e4e8f6] flex items-center gap-3 text-left transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-white text-[#814e6f] flex items-center justify-center shadow-xs shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#171c25]">Safe Dating Playbook</div>
                  <div className="text-[11px] text-[#5b403f]">
                    Check-in timers, emergency contact, and arrival guidelines
                  </div>
                </div>
              </button>

              {/* Unmatch & Close DM */}
              {!confirmUnmatch ? (
                <button
                  onClick={() => setConfirmUnmatch(true)}
                  className="w-full p-3 rounded-2xl bg-[#f0f3ff] hover:bg-[#e4e8f6] flex items-center gap-3 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-full bg-white text-[#5b403f] flex items-center justify-center shadow-xs shrink-0">
                    <UserMinus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#171c25]">Unmatch {partner.name}</div>
                    <div className="text-[11px] text-[#5b403f]">
                      Closes this DM and revokes audio & video calling access
                    </div>
                  </div>
                </button>
              ) : (
                <div className="p-3 rounded-2xl bg-[#fff4f4] border border-[#ffdad6] space-y-2">
                  <p className="text-xs font-bold text-[#171c25]">
                    Unmatch {partner.name}?
                  </p>
                  <p className="text-[11px] text-[#5b403f]">
                    This removes the conversation and disables audio and video calls with {partner.name.split(' ')[0]}.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmUnmatch(false)}
                      className="flex-1 py-2 rounded-xl bg-white border border-[#dee2f0] text-xs font-bold text-[#171c25]"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        setShowSafetySheet(false);
                        unmatchChat(chat.id);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#ba1a1a] text-white text-xs font-bold"
                    >
                      Confirm Unmatch
                    </button>
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  setShowSafetySheet(false);
                  setShowReportModal(true);
                }}
                className="w-full p-3 rounded-2xl bg-[#ffdad6]/40 hover:bg-[#ffdad6] flex items-center gap-3 text-left transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-[#ba1a1a] text-white flex items-center justify-center shadow-xs shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#ba1a1a]">Block & Report {partner.name}</div>
                  <div className="text-[11px] text-[#93000a]">
                    Exports conversation log as evidence to safety moderation
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal with active chat evidence */}
      {showReportModal && (
        <ReportModal
          targetUser={partner}
          availableEvidenceMessages={allChatMessages.map(m => ({ id: m.id, body: m.body, sent_at: m.sent_at }))}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
};
