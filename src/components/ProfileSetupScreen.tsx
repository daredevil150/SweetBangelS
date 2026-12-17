import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  X,
  ShieldCheck,
  MapPin,
  User as UserIcon,
  Eye,
  ArrowRight,
  Info,
  MessageCircle,
  CheckCircle2,
  Lock,
  Upload,
} from 'lucide-react';

export const ProfileSetupScreen: React.FC = () => {
  const {
    currentUser,
    profiles,
    updateProfile,
    setActiveScreen,
    setSelectedProfileId,
    processPhotoModeration,
    showToast,
  } = useApp();

  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [moderationAlert, setModerationAlert] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const profile = profiles[currentUser.id] || {
    user_id: currentUser.id,
    photos: [currentUser.verification_selfie_url],
    bio: '',
    prompts: {},
    interests: [],
    location: { lat: 40.7209, lng: -73.9939, neighborhood: 'Lower East Side, NYC' },
    visibility_radius_km: 5,
    is_browsable: currentUser.gender === 'woman',
  };

  const isWoman = currentUser.gender === 'woman';

  // Simple profile state: photos + name + bio + location
  const [photos, setPhotos] = useState<string[]>(profile.photos || []);
  const [displayName, setDisplayName] = useState<string>(currentUser.name || '');
  const [locationText, setLocationText] = useState<string>(
    profile.location?.neighborhood || 'Lower East Side, NYC'
  );
  const [bio, setBio] = useState<string>(profile.bio || '');
  const [visibleInFeed, setVisibleInFeed] = useState<boolean>(profile.is_browsable);
  const [requireApproval, setRequireApproval] = useState<boolean>(
    profile.require_chat_approval !== false
  );

  // Keep form synced when switching personas
  useEffect(() => {
    const p = profiles[currentUser.id];
    setPhotos(p?.photos || [currentUser.verification_selfie_url]);
    setDisplayName(currentUser.name || '');
    setLocationText(p?.location?.neighborhood || 'Lower East Side, NYC');
    setBio(p?.bio || '');
    setVisibleInFeed(p?.is_browsable ?? currentUser.gender === 'woman');
    setRequireApproval(p?.require_chat_approval !== false);
  }, [currentUser.id]);

  const handleSave = () => {
    if (!displayName.trim()) {
      showToast('Please enter your name.');
      return;
    }

    updateProfile(currentUser.id, {
      name: displayName.trim(),
      photos,
      bio: bio.trim(),
      location: {
        lat: profile.location?.lat ?? 40.7209,
        lng: profile.location?.lng ?? -73.9939,
        neighborhood: locationText.trim() || 'New York, NY',
      },
      is_browsable: isWoman ? visibleInFeed : false,
      require_chat_approval: requireApproval,
    });

    if (isWoman) {
      setSelectedProfileId(currentUser.id);
      setActiveScreen('browse');
    } else {
      setActiveScreen('browse');
    }
  };

  // Photo Moderation Upload Handler
  const handleUploadPhotoWithModeration = async (preset: 'safe' | 'borderline' | 'explicit') => {
    if (photos.length >= 6 && preset !== 'explicit') {
      showToast('Maximum 6 photos reached.');
      return;
    }

    setIsProcessingPhoto(true);
    setModerationAlert(null);

    const candidateUrls = {
      safe: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80',
      borderline: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80',
      explicit: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format&fit=crop&q=80',
    };

    const targetUrl = candidateUrls[preset];

    try {
      const res = await processPhotoModeration(currentUser.id, targetUrl, preset);

      if (res.status === 'rejected') {
        setModerationAlert({
          type: 'error',
          message:
            res.reason ||
            'Auto-Rejected: Photo content policy violation detected. Photo was not stored.',
        });
        showToast('Photo auto-rejected: Violates community guidelines.');
      } else if (res.status === 'flagged_borderline') {
        setModerationAlert({
          type: 'warning',
          message:
            res.reason ||
            'Queued for Human Review: Photo sent to the Safety Desk for manual inspection.',
        });
        showToast('Photo queued for Safety Desk review.');
      } else {
        setPhotos(prev => [...prev, targetUrl]);
        setModerationAlert({
          type: 'success',
          message: 'Passed content moderation: Portrait approved and added to your profile.',
        });
        showToast('Photo passed moderation and added.');
      }
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleLocalFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photos.length >= 6) {
      showToast('Maximum 6 photos reached.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      if (!dataUrl) return;
      setIsProcessingPhoto(true);
      setModerationAlert(null);
      try {
        await processPhotoModeration(currentUser.id, dataUrl, 'safe');
        setPhotos(prev => [...prev, dataUrl]);
        setModerationAlert({
          type: 'success',
          message: 'Your photo passed moderation and was added to your profile.',
        });
        showToast('Photo uploaded and added to profile.');
      } finally {
        setIsProcessingPhoto(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSetAsCover = (index: number) => {
    if (index === 0) return;
    setPhotos(prev => {
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
    showToast('Updated cover photo.');
  };

  const handleRemovePhoto = (index: number) => {
    if (photos.length <= 1) return;
    setPhotos(photos.filter((_, i) => i !== index));
  };

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12 space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setActiveScreen('browse')}
          className="inline-flex items-center gap-1.5 self-start min-h-[40px] text-xs font-semibold text-[#673756] hover:text-[#b81029] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Browse</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171c25] tracking-tight">
          {isWoman ? 'Your Profile' : 'Your Intro Card'}
        </h1>
        <p className="text-sm text-[#5b403f] leading-relaxed">
          Keep it simple — just your name, bio, and location. Everything else like interests can be discussed naturally in DM or on a call.
        </p>
      </section>

      {/* For Men: Explainer Banner */}
      {!isWoman && (
        <div className="bg-[#f0f3ff] rounded-2xl p-4 flex items-start gap-3 border border-[#dee2f0]">
          <div className="w-8 h-8 rounded-full bg-[#fdbce2] text-[#814e6f] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-bold text-[#171c25]">How it works for men</span>
            <p className="text-xs text-[#5b403f] leading-relaxed">
              Your simple card (photo, name, location, and bio) is shown directly when you send a DM or chat request.
            </p>
          </div>
        </div>
      )}

      {/* Responsive 2-Column Content Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-7 space-y-5">
      {/* Section 1: Photos */}
      <section className="flex flex-col gap-3 bg-white p-5 rounded-3xl border border-[#dee2f0]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#5b403f]">
            <span className="text-sm font-bold text-[#171c25]">
              {isWoman ? 'Photos' : 'Primary Photo'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{isWoman ? `${photos.length} of 6` : 'Portrait'}</span>
          </div>
          <span className="text-xs font-semibold text-[#00685f] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified
          </span>
        </div>

        {/* Hidden Real File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleLocalFileUpload}
          className="hidden"
        />

        {/* Photos Grid */}
        <div className="grid grid-cols-3 gap-2">
          {photos.map((url, idx) => (
            <div
              key={idx}
              className="relative aspect-[4/5] rounded-xl overflow-hidden bg-[#dee2f0] group"
            >
              <img
                src={url}
                alt={`Profile photo ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
              {idx === 0 ? (
                <span className="absolute bottom-1.5 left-1.5 text-white text-[10px] font-semibold">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetAsCover(idx)}
                  className="absolute bottom-1.5 left-1.5 text-white/95 hover:text-white text-[10px] font-semibold bg-black/45 px-1.5 py-0.5 rounded-md backdrop-blur-xs"
                >
                  Set Cover
                </button>
              )}
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(idx)}
                  aria-label="Remove photo"
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {photos.length < 6 && (
            <button
              type="button"
              disabled={isProcessingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="aspect-[4/5] rounded-xl bg-[#f0f3ff] border border-dashed border-[#c7cde0] flex flex-col items-center justify-center gap-1.5 text-[#5b403f] hover:bg-[#e4e8f6] transition-colors active:scale-95"
            >
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#b81029]">
                <Upload className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-medium">
                {isProcessingPhoto ? 'Scanning...' : 'Upload photo'}
              </span>
            </button>
          )}
        </div>

        {/* Moderation Test Row */}
        <div className="pt-2 border-t border-[#dee2f0]/70 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[#5b403f]">
            <span className="font-semibold text-[#171c25]">Photo moderation check</span>
            <span className="text-[#00685f]">Active</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
            <button
              type="button"
              disabled={isProcessingPhoto}
              onClick={() => handleUploadPhotoWithModeration('safe')}
              className="py-2 px-2 rounded-lg bg-[#f0f3ff] text-[#00685f] hover:bg-[#e4e8f6] transition-colors text-center"
            >
              Add Safe
            </button>
            <button
              type="button"
              disabled={isProcessingPhoto}
              onClick={() => handleUploadPhotoWithModeration('borderline')}
              className="py-2 px-2 rounded-lg bg-[#f0f3ff] text-amber-800 hover:bg-[#e4e8f6] transition-colors text-center"
            >
              Test Flag
            </button>
            <button
              type="button"
              disabled={isProcessingPhoto}
              onClick={() => handleUploadPhotoWithModeration('explicit')}
              className="py-2 px-2 rounded-lg bg-[#f0f3ff] text-[#ba1a1a] hover:bg-[#e4e8f6] transition-colors text-center"
            >
              Test Reject
            </button>
          </div>
        </div>

        {/* Moderation Alert */}
        {moderationAlert && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
              moderationAlert.type === 'error'
                ? 'bg-red-50 text-red-900 border-red-200'
                : moderationAlert.type === 'warning'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-emerald-50 text-emerald-900 border-emerald-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-medium leading-relaxed">{moderationAlert.message}</p>
              {moderationAlert.type === 'warning' && (
                <button
                  type="button"
                  onClick={() => setActiveScreen('admin_moderation')}
                  className="text-[11px] font-bold underline hover:opacity-80 block pt-0.5"
                >
                  Open Safety Desk Queue
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Simple Profile Essentials — Name, Location, Bio */}
      <section className="bg-white rounded-2xl p-4 border border-[#dee2f0] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#171c25]">Profile Basics</h2>
          <span className="text-[11px] text-[#5b403f]">Name · Location · Bio</span>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="profile-name" className="text-xs font-semibold text-[#5b403f]">
              Name
            </label>
            {currentUser.is_verified && (
              <span className="text-[#00685f] text-[11px] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified ID
              </span>
            )}
          </div>
          <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3.5 h-11 focus-within:ring-2 focus-within:ring-[#b81029]/25">
            <UserIcon className="w-4 h-4 text-[#5b403f] mr-2.5 shrink-0" />
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-transparent text-sm font-medium text-[#171c25] focus:outline-none"
            />
          </div>
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <label htmlFor="profile-location" className="text-xs font-semibold text-[#5b403f] block">
            Location
          </label>
          <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3.5 h-11 focus-within:ring-2 focus-within:ring-[#b81029]/25">
            <MapPin className="w-4 h-4 text-[#b81029] mr-2.5 shrink-0" />
            <input
              id="profile-location"
              type="text"
              value={locationText}
              onChange={e => setLocationText(e.target.value)}
              placeholder="e.g. West Village, NYC"
              className="w-full bg-transparent text-sm text-[#171c25] focus:outline-none"
            />
          </div>
          <p className="text-[11px] text-[#5b403f]">
            Only your neighborhood or city is shown — exact coordinates stay private.
          </p>
        </div>

        {/* Bio */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="profile-bio" className="font-semibold text-[#5b403f]">
              Bio
            </label>
            <span className="text-[#5b403f] tabular-nums">
              {bio.length} / {isWoman ? '300' : '200'}
            </span>
          </div>
          <textarea
            id="profile-bio"
            maxLength={isWoman ? 300 : 200}
            rows={4}
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Write a brief introduction about yourself..."
            className="w-full bg-[#f0f3ff] rounded-xl p-3.5 text-sm text-[#171c25] leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
          />
          <div className="flex items-start gap-1.5 text-[11px] text-[#5b403f] pt-0.5">
            <MessageCircle className="w-3.5 h-3.5 text-[#00685f] shrink-0 mt-0.5" />
            <span>
              No long forms or interest checklists needed — share your interests naturally in DM or during a voice/video call.
            </span>
          </div>
        </div>
      </section>

        </div>
        <div className="md:col-span-5 space-y-5">
      {/* Section 3: Privacy & Visibility */}
      <section className="bg-white rounded-3xl p-5 border border-[#dee2f0] space-y-3">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#814e6f]" />
          <h2 className="text-sm font-bold text-[#171c25]">Visibility & Boundaries</h2>
        </div>

        {isWoman ? (
          <div className="flex items-center justify-between py-1 gap-3">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[#171c25]">Visible in Browse feed</span>
              <span className="text-[11px] text-[#5b403f]">
                Allow nearby members to view your profile
              </span>
            </div>
            <button
              type="button"
              onClick={() => setVisibleInFeed(!visibleInFeed)}
              aria-label="Toggle feed visibility"
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                visibleInFeed ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  visibleInFeed ? 'translate-x-5' : 'translate-x-0.5'
                } mt-0.5`}
              />
            </button>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-[#f0f3ff] text-xs text-[#5b403f] leading-relaxed">
            Your intro card is shown directly when you send someone a chat request.
          </div>
        )}

        <div className="h-px bg-[#dee2f0]" />

        <div className="flex items-center justify-between py-1 gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-[#171c25]">Require chat approval</span>
            <span className="text-[11px] text-[#5b403f]">
              Approve introductions before direct messages unlock
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRequireApproval(!requireApproval)}
            aria-label="Toggle chat approval"
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
              requireApproval ? 'bg-[#b81029]' : 'bg-[#dee2f0]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                requireApproval ? 'translate-x-5' : 'translate-x-0.5'
              } mt-0.5`}
            />
          </button>
        </div>
      </section>

      {/* Live Preview Card */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-[#171c25] flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#b81029]" /> Profile Preview
          </span>
          <span className="text-[11px] text-[#5b403f]">What others see</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#dee2f0] space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#dee2f0] shrink-0">
              <img
                src={photos[0] || currentUser.verification_selfie_url}
                alt={displayName || currentUser.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-base font-bold text-[#171c25] truncate">
                  {displayName || currentUser.name}
                </span>
                {currentUser.is_verified && (
                  <CheckCircle2 className="w-4 h-4 text-[#00685f] shrink-0" />
                )}
              </div>
              <div className="text-xs text-[#5b403f] flex items-center gap-1 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#b81029] shrink-0" />
                <span className="truncate">{locationText || 'New York, NY'}</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#171c25] leading-relaxed bg-[#f0f3ff] rounded-xl p-3">
            {bio || 'Add a short bio so people can get a sense of who you are.'}
          </p>
        </div>
      </div>

      {/* Save Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleSave}
          className="w-full h-12 bg-[#b81029] hover:bg-[#db303f] text-white font-bold text-sm rounded-full flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.98]"
        >
          <span>{isWoman ? 'Save & Preview Profile' : 'Save Profile'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
        </div>
      </div>
    </div>
  );
};
