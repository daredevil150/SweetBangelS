import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowRight,
  LayoutGrid,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  BadgeCheck,
  Video,
  MapPin,
} from 'lucide-react';

export const ManifestoScreen: React.FC = () => {
  const { setActiveScreen, users, profiles } = useApp();
  const [activeSlide, setActiveSlide] = useState(0);

  const slides = [
    {
      step: '01 / 03',
      kicker: 'Intentional discovery',
      title: 'No more endless swiping.',
      desc: "Dating shouldn't feel like a slot machine. Browse verified people nearby at your own pace with simple profiles — just name, bio, and location.",
    },
    {
      step: '02 / 03',
      kicker: 'Conversations you control',
      title: 'Connect in DM, then call.',
      desc: 'Skip the checklists and talk naturally. Direct messages require your approval, and audio and video calls unlock only with people you accept.',
    },
    {
      step: '03 / 03',
      kicker: 'Biometric liveness',
      title: 'Real people only.',
      desc: 'Selfie-liveness verification and built-in in-person date check-in tools keep the community authentic, respectful, and safe.',
    },
  ];

  const current = slides[activeSlide];
  const showcaseProfiles = users
    .filter(u => u.gender === 'woman' && profiles[u.id]?.photos?.[0])
    .slice(0, 2);

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-8">
      {/* Top Brand Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#b81029] flex items-center justify-center text-white shadow-xs">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <span className="text-lg font-extrabold text-[#171c25] tracking-tight">sweetBangels</span>
        </div>

        <button
          type="button"
          onClick={() => setActiveScreen('browse')}
          className="text-xs font-bold text-[#b81029] hover:underline min-h-[40px] px-2"
        >
          Open App
        </button>
      </div>

      {/* Hero Split: Narrative Left + Live Directory Preview Right */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-6 space-y-5">
          <div className="flex items-center gap-2 text-xs text-[#5b403f]">
            <span className="font-bold text-[#b81029]">{current.kicker}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{current.step}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#171c25] tracking-tight leading-[1.15]">
            {current.title}
          </h1>

          <p className="text-sm sm:text-base text-[#5b403f] leading-relaxed">
            {current.desc}
          </p>

          {/* Carousel Controls */}
          <div className="flex items-center gap-2 pt-1">
            {slides.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setActiveSlide(idx)}
                aria-label={`Slide ${idx + 1}: ${s.title}`}
                className={`h-2 rounded-full transition-all duration-200 ${
                  activeSlide === idx
                    ? 'w-8 bg-[#b81029]'
                    : 'w-2.5 bg-[#dee2f0] hover:bg-[#8f6f6e]'
                }`}
              />
            ))}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveScreen('auth')}
              className="h-12 px-6 bg-[#b81029] hover:bg-[#db303f] active:scale-[0.98] text-white font-bold text-sm rounded-full shadow-md flex items-center justify-center gap-2 transition-all whitespace-nowrap"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('browse')}
              className="h-12 px-6 bg-white hover:bg-[#f0f3ff] border border-[#dee2f0] text-[#171c25] font-bold text-sm rounded-full transition-colors whitespace-nowrap"
            >
              Browse Nearby
            </button>
          </div>
        </div>

        {/* Right: Clean Real-Profile Preview Grid */}
        <div className="md:col-span-6">
          <div className="rounded-3xl bg-white p-4 border border-[#dee2f0] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#5b403f] px-1">
              <span className="font-bold text-[#171c25]">Verified neighborhood gallery</span>
              <span>Name · Bio · Location</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {showcaseProfiles.map(member => {
                const p = profiles[member.id];
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setActiveScreen('browse')}
                    className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#e4e8f6] text-left group"
                  >
                    <img
                      src={p.photos[0] || member.verification_selfie_url}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 text-white space-y-0.5">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-extrabold truncate">{member.name}</span>
                        {member.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#7af7e8] shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-white/90 truncate">
                        <MapPin className="w-3 h-3 text-[#ffdad8] shrink-0" />
                        <span className="truncate">{p.location.neighborhood || 'New York, NY'}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Feature Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
        <button
          type="button"
          onClick={() => setActiveScreen('browse')}
          className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-[#dee2f0] hover:border-[#b81029]/40 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-[#ffdad8] flex items-center justify-center text-[#b81029] shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-sm font-bold text-[#171c25] flex items-center justify-between">
              <span>Simple Profiles</span>
              <ChevronRight className="w-4 h-4 text-[#8f6f6e]" />
            </div>
            <p className="text-xs text-[#5b403f] leading-relaxed">
              Just name, bio, and location — save the deeper conversations for DM.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveScreen('requests')}
          className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-[#dee2f0] hover:border-[#814e6f]/40 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-[#fdbce2] flex items-center justify-center text-[#814e6f] shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-sm font-bold text-[#171c25] flex items-center justify-between">
              <span>Consent-First Calls</span>
              <ChevronRight className="w-4 h-4 text-[#8f6f6e]" />
            </div>
            <p className="text-xs text-[#5b403f] leading-relaxed">
              Audio and video calls unlock strictly after you accept a connection.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveScreen('safety')}
          className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-[#dee2f0] hover:border-[#008379]/40 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-[#eef7f6] flex items-center justify-center text-[#008379] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-sm font-bold text-[#171c25] flex items-center justify-between">
              <span>Verified & Protected</span>
              <ChevronRight className="w-4 h-4 text-[#8f6f6e]" />
            </div>
            <p className="text-xs text-[#5b403f] leading-relaxed">
              Selfie-liveness checks, emergency check-in timers, and instant blocking.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};
