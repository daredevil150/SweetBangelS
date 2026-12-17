import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Gender, LivenessFrame, VerificationStatus } from '../types';
import {
  Shield,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Camera,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  MapPin,
  Phone,
  Eye,
  EyeOff,
  AlertOctagon,
  User as UserIcon,
  KeyRound,
} from 'lucide-react';
import { runLivenessAndFaceMatch } from '../utils/moderationApi';
import { isValidPhoneNumber } from '../utils/authCrypto';

type AuthMode = 'sign_in' | 'sign_up';

const DEMO_ACCOUNTS = [
  { name: 'Elena Vance', role: 'Woman · Verified', phone: '+1 (555) 234-8901', pass: 'sweet1234' },
  { name: 'Alex Rivera', role: 'Man · Verified', phone: '+1 (555) 892-4412', pass: 'sweet1234' },
];

export const AuthScreen: React.FC = () => {
  const {
    isAuthenticated,
    signInWithPhone,
    registerUser,
    sendVerificationCode,
    verifyCode,
    checkAgeEligibility,
    submitLivenessVerification,
    setActiveScreen,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('sign_in');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- Sign In State ---
  const [signInPhone, setSignInPhone] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  // --- Sign Up State ---
  const [fullName, setFullName] = useState('');
  const [signUpPhone, setSignUpPhone] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [neighborhood, setNeighborhood] = useState('');
  const [bio, setBio] = useState('');

  // Optional SMS 2FA verification state
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [isPhoneCodeVerified, setIsPhoneCodeVerified] = useState(false);

  // DOB & Gender
  const [month, setMonth] = useState('10');
  const [day, setDay] = useState('24');
  const [year, setYear] = useState('1998');
  const [gender, setGender] = useState<Gender>('woman');

  // Primary Uploaded Profile Photo (biometric anchor)
  const primaryPhotoUrl =
    gender === 'man'
      ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuAgMvASbmEz2An9ZaES-v3m_waVigFDFOBd4hvn4XR_q9zCT4SiNJ2ouBGlewW_gTxMdmJF0JGfeNDXANebuLQv2ftP7Huv1inE3O8iTSNuJlSSw2tbqgAcF4BenmPQqLP5XRI-7nUMEUALqfxLIMOVn9hnJPzYsgLr_NpW5gdIAHqd5UqyCrIS5n2o7jULCPZchsW3z5zk_RFvh2gQZxRrpkv2A6AqUMXOVYcQSGy_CF8VMOuYyLcsZQ'
      : 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQZjKERdv0TaHVse3Kf_DBxe2Ubis4iaPxSL2HUdpUCQdyjFx3Dgv4ezPAQW_M-gmZonLWlGS0KovwwjfvdnrtOeozFApLpV_BvIDkXmP7GazjFqFu08Bf-23xn0hMqlMQvQGELjXjuLO3qraM1FibU-DDLzLW1q7aRhc76pYke4xHFQxPwr-FVdJAEjlO3KW1rGbfmbiK_3TgrVCAKlN_ldTZTHKQeeDmmKcQQQF9ozAHQ-aYAmqXfQ';

  // 3D Liveness Multi-Frame State
  const [showLivenessPanel, setShowLivenessPanel] = useState(false);
  const [livenessStage, setLivenessStage] = useState<
    'idle' | 'recording_neutral' | 'recording_left' | 'recording_right' | 'recording_smile' | 'analyzing' | 'completed'
  >('idle');
  const [livenessResult, setLivenessResult] = useState<{
    status: VerificationStatus;
    faceMatchScore: number;
    antiSpoofScore: number;
    reason?: string;
  }>({
    status: 'verified',
    faceMatchScore: 96.4,
    antiSpoofScore: 99.1,
  });

  const [capturedFrames] = useState<LivenessFrame[]>([
    {
      angle: 'neutral',
      frame_url:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBQZjKERdv0TaHVse3Kf_DBxe2Ubis4iaPxSL2HUdpUCQdyjFx3Dgv4ezPAQW_M-gmZonLWlGS0KovwwjfvdnrtOeozFApLpV_BvIDkXmP7GazjFqFu08Bf-23xn0hMqlMQvQGELjXjuLO3qraM1FibU-DDLzLW1q7aRhc76pYke4xHFQxPwr-FVdJAEjlO3KW1rGbfmbiK_3TgrVCAKlN_ldTZTHKQeeDmmKcQQQF9ozAHQ-aYAmqXfQ',
      timestamp: '12:00:01',
    },
    {
      angle: 'turn_left',
      frame_url:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDFbp6S2l1DaA23smiikWxyS4kijWiVaC_m2UfmR94YCka3VSJcKINNqlCdA1SFdhQpSP6JtLmfi4ybf-d3u2GDwQWHfha2R2JFvGAic4C0RZHcYHH1Npcsu6s8NfKv3p_NMPDSV1_WkoiWVZizhS1s7nyyuixNa_3X3exvQvgYpdEH7KI3bYkkC6dwRd3YYvlhJwZbwLyhUz86HuNDfKDgRR2huf5FNO94phUXNh5LqxeFLLeLlC7VQg',
      timestamp: '12:00:03',
    },
    {
      angle: 'turn_right',
      frame_url:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDYRGlMThvoorUhcFFMwyHkfikA9MJYVm7GSYEDI5p8d7eQPP1fuepGpMcv1PpOgdaXk-CzlHcGYsCC_bfJCv_6slivrln46KWGW6w-XZ2IjreCWkOFmJBWUKg-_lG9WRc1tmTJ2fRlC2NXol0TMUD_1IIjPbGwtsvWZRhPQKzrAKGiJbGJ8buOp3dblxRWzIMTv85sbBNiCZuPRxBRbRWpCNuM2LQcrs8gdfNXRZIzKYfbKMA3cl39Iw',
      timestamp: '12:00:05',
    },
    {
      angle: 'smile',
      frame_url:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      timestamp: '12:00:07',
    },
  ]);

  const [simulationScenario, setSimulationScenario] = useState<'pass' | 'mismatch' | 'spoof'>('pass');

  const livenessTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearLivenessTimers = () => {
    livenessTimersRef.current.forEach(t => clearTimeout(t));
    livenessTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearLivenessTimers();
  }, []);

  const dobFormatted = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const ageCheck = checkAgeEligibility(dobFormatted);

  const passwordStrength = (() => {
    if (!signUpPassword) return null;
    if (signUpPassword.length < 6) return { label: 'Too short (min 6 chars)', color: 'text-[#ba1a1a]' };
    const hasNumber = /\d/.test(signUpPassword);
    const hasLetter = /[a-zA-Z]/.test(signUpPassword);
    if (signUpPassword.length >= 10 && hasNumber && hasLetter) {
      return { label: 'Strong password', color: 'text-[#00685f]' };
    }
    return { label: 'Good password', color: 'text-[#008379]' };
  })();

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFormError(null);
  };

  // --- Handlers ---
  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isValidPhoneNumber(signInPhone)) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    if (!signInPassword) {
      setFormError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signInWithPhone(signInPhone, signInPassword);
      if (!result.success) {
        setFormError(result.error || 'Unable to sign in. Please check your credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendCode = () => {
    setFormError(null);
    if (!isValidPhoneNumber(signUpPhone)) {
      setFormError('Enter a valid phone number before requesting a verification code.');
      return;
    }
    const code = sendVerificationCode(signUpPhone.trim());
    setIsCodeSent(true);
    setVerificationCode(code);
  };

  const handleVerifyCode = () => {
    const ok = verifyCode(signUpPhone.trim(), verificationCode);
    if (ok) {
      setIsPhoneCodeVerified(true);
      setIsCodeSent(false);
    } else {
      setFormError('Invalid or expired 6-digit code. Request a new code or enter 123456.');
    }
  };

  const startLivenessFlow = (forcedScenario?: 'pass' | 'mismatch' | 'spoof') => {
    clearLivenessTimers();
    const scenario = forcedScenario || simulationScenario;
    setLivenessStage('recording_neutral');

    livenessTimersRef.current.push(
      setTimeout(() => setLivenessStage('recording_left'), 700),
      setTimeout(() => setLivenessStage('recording_right'), 1400),
      setTimeout(() => setLivenessStage('recording_smile'), 2100),
      setTimeout(async () => {
        setLivenessStage('analyzing');
        const frames = capturedFrames.map(f => f.frame_url);
        const res = await runLivenessAndFaceMatch(frames, primaryPhotoUrl, scenario);

        if (res.flagged_for_manual_review || !res.face_match_passed || !res.liveness_passed) {
          setLivenessResult({
            status: 'pending_review',
            faceMatchScore: res.match_confidence,
            antiSpoofScore: res.anti_spoof_score,
            reason: res.mismatch_reason || 'Biometric mismatch flagged for manual desk review.',
          });
          setLivenessStage('completed');
          showToast('Biometric mismatch flagged: profile publishing will wait for safety review.');
        } else {
          setLivenessResult({
            status: 'verified',
            faceMatchScore: res.match_confidence,
            antiSpoofScore: res.anti_spoof_score,
          });
          setLivenessStage('completed');
          showToast(`3D Liveness & Face Match verified (${res.match_confidence.toFixed(1)}% match).`);
        }
      }, 2800)
    );
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!isValidPhoneNumber(signUpPhone)) {
      setFormError('Please enter a valid phone number (7–15 digits).');
      return;
    }
    if (signUpPassword.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (signUpPassword !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    if (!ageCheck.isEligible) {
      setFormError(ageCheck.reason || 'You must be at least 18 years old to join.');
      return;
    }

    setIsSubmitting(true);
    try {
      const isPendingReview = livenessResult.status === 'pending_review';
      const result = await registerUser({
        name: fullName.trim(),
        dob: dobFormatted,
        gender,
        email_or_phone: signUpPhone.trim(),
        password: signUpPassword,
        neighborhood: neighborhood.trim() || undefined,
        bio: bio.trim() || undefined,
        selfie_url: primaryPhotoUrl,
        verification_status: livenessResult.status,
      });

      if (result.success) {
        if (isPendingReview && result.user) {
          submitLivenessVerification(
            result.user.id,
            capturedFrames,
            primaryPhotoUrl,
            simulationScenario
          );
          showToast('Account created & sent to Safety Desk for verification review.');
        }
        setActiveScreen('browse');
      } else {
        setFormError(result.error || 'Could not create account.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-start px-4 pt-8 pb-24">
      <div className="w-full max-w-md space-y-6">
        {/* Top Brand Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#b81029] flex items-center justify-center text-white shadow-xs">
              <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 fill-current" aria-hidden="true">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            <div>
              <span className="text-lg font-extrabold text-[#171c25] tracking-tight block leading-none">
                sweetBangels
              </span>
              <span className="text-[11px] text-[#5b403f]">
                Intentional dating · Verified members
              </span>
            </div>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setActiveScreen('browse')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#5b403f] hover:text-[#171c25] min-h-[40px] px-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
        </div>

        {/* Mode Segmented Switcher */}
        <div className="grid grid-cols-2 gap-1 bg-[#e4e8f6] p-1 rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => switchMode('sign_in')}
            className={`h-11 rounded-xl transition-all ${
              mode === 'sign_in'
                ? 'bg-white text-[#171c25] shadow-xs'
                : 'text-[#5b403f] hover:text-[#171c25]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('sign_up')}
            className={`h-11 rounded-xl transition-all ${
              mode === 'sign_up'
                ? 'bg-white text-[#171c25] shadow-xs'
                : 'text-[#5b403f] hover:text-[#171c25]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Global Inline Error Banner */}
        {formError && (
          <div
            role="alert"
            className="p-3 rounded-2xl bg-[#ffdad6] border border-[#ba1a1a]/25 text-[#93000a] text-xs font-semibold flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* ==================== SIGN IN VIEW ==================== */}
        {mode === 'sign_in' && (
          <div className="space-y-4">
            <form
              onSubmit={handleSignInSubmit}
              className="bg-white rounded-3xl p-5 sm:p-6 border border-[#dee2f0] shadow-xs space-y-4"
            >
              <div className="space-y-1">
                <h1 className="text-xl font-extrabold text-[#171c25] tracking-tight">
                  Welcome back
                </h1>
                <p className="text-xs text-[#5b403f]">
                  Sign in with your phone number and password.
                </p>
              </div>

              {/* Phone Number */}
              <div className="space-y-1.5">
                <label
                  htmlFor="signin-phone"
                  className="text-xs font-bold text-[#171c25] block"
                >
                  Phone Number
                </label>
                <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                  <Phone className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
                  <input
                    id="signin-phone"
                    type="tel"
                    autoComplete="tel"
                    value={signInPhone}
                    onChange={e => {
                      setSignInPhone(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="+1 (555) 234-8901"
                    className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="signin-password"
                  className="text-xs font-bold text-[#171c25] block"
                >
                  Password
                </label>
                <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                  <KeyRound className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
                  <input
                    id="signin-password"
                    type={showSignInPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={signInPassword}
                    onChange={e => {
                      setSignInPassword(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignInPassword(prev => !prev)}
                    aria-label={showSignInPassword ? 'Hide password' : 'Show password'}
                    className="p-1.5 text-[#5b403f] hover:text-[#171c25]"
                  >
                    {showSignInPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 rounded-full bg-[#b81029] hover:bg-[#9c0d23] active:scale-[0.98] disabled:opacity-60 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
              >
                <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-xs text-[#5b403f] pt-1">
                New to sweetBangels?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('sign_up')}
                  className="font-bold text-[#b81029] hover:underline"
                >
                  Create an account
                </button>
              </p>
            </form>

            {/* Quick-Fill Demo Accounts Helper */}
            <div className="bg-white rounded-2xl p-4 border border-[#dee2f0] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#171c25]">Quick Demo Sign In</span>
                <span className="text-[11px] text-[#5b403f] font-mono">Pass: sweet1234</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map(acc => (
                  <button
                    key={acc.phone}
                    type="button"
                    onClick={() => {
                      setSignInPhone(acc.phone);
                      setSignInPassword(acc.pass);
                      setFormError(null);
                    }}
                    className="p-2.5 rounded-xl bg-[#f0f3ff] hover:bg-[#e4e8f6] border border-[#dee2f0]/70 text-left transition-colors"
                  >
                    <div className="text-xs font-bold text-[#171c25] truncate">{acc.name}</div>
                    <div className="text-[10px] text-[#5b403f] font-mono truncate">{acc.phone}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SIGN UP VIEW ==================== */}
        {mode === 'sign_up' && (
          <form onSubmit={handleSignUpSubmit} className="space-y-4">
            {/* Card 1: Credentials & Identity */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#dee2f0] shadow-xs space-y-4">
              <div className="space-y-1">
                <h1 className="text-xl font-extrabold text-[#171c25] tracking-tight">
                  Create your account
                </h1>
                <p className="text-xs text-[#5b403f]">
                  Sign up with your phone number and password. Profiles stay simple — just name, bio, and location.
                </p>
              </div>

              {/* Name & Gender */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="signup-name" className="text-xs font-bold text-[#171c25] block">
                    Full Name
                  </label>
                  <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                    <UserIcon className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="signup-gender" className="text-xs font-bold text-[#171c25] block">
                    Gender
                  </label>
                  <select
                    id="signup-gender"
                    value={gender}
                    onChange={e => setGender(e.target.value as Gender)}
                    className="w-full h-11 bg-[#f0f3ff] rounded-xl px-3 text-xs font-semibold text-[#171c25] border border-[#dee2f0] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  >
                    <option value="woman">Woman (shown in Browse)</option>
                    <option value="man">Man (chat requests only)</option>
                    <option value="non-binary">Non-binary</option>
                  </select>
                </div>
              </div>

              {/* Phone Number + Optional SMS Verification */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="signup-phone" className="text-xs font-bold text-[#171c25]">
                    Phone Number
                  </label>
                  {isPhoneCodeVerified ? (
                    <span className="text-[11px] font-bold text-[#00685f] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> SMS Verified
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#5b403f] flex items-center gap-1">
                      <Shield className="w-3 h-3 text-[#008379]" /> Used for Sign In
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <div className="flex-1 flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                    <Phone className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
                    <input
                      id="signup-phone"
                      type="tel"
                      autoComplete="tel"
                      value={signUpPhone}
                      onChange={e => {
                        setSignUpPhone(e.target.value);
                        setIsPhoneCodeVerified(false);
                        setIsCodeSent(false);
                        setFormError(null);
                      }}
                      placeholder="+1 (555) 000-0000"
                      className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendCode}
                    className="h-11 px-3.5 rounded-xl bg-[#171c25] hover:bg-black text-white text-xs font-bold shrink-0 transition-colors"
                  >
                    {isCodeSent ? 'Resend' : 'Verify SMS'}
                  </button>
                </div>

                {isCodeSent && !isPhoneCodeVerified && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={verificationCode}
                      onChange={e => setVerificationCode(e.target.value)}
                      placeholder="6-digit SMS code"
                      className="flex-1 h-10 bg-[#f0f3ff] rounded-xl px-3 text-xs text-center font-mono font-bold tracking-widest border border-[#dee2f0]"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCode}
                      className="h-10 px-4 rounded-xl bg-[#008379] hover:bg-[#00685f] text-white text-xs font-bold shrink-0"
                    >
                      Confirm
                    </button>
                  </div>
                )}
              </div>

              {/* Password & Confirm Password */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="signup-password" className="text-xs font-bold text-[#171c25]">
                      Password
                    </label>
                    {passwordStrength && (
                      <span className={`text-[11px] font-semibold ${passwordStrength.color}`}>
                        {passwordStrength.label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                    <KeyRound className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
                    <input
                      id="signup-password"
                      type={showSignUpPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={signUpPassword}
                      onChange={e => {
                        setSignUpPassword(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="At least 6 characters"
                      className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPassword(prev => !prev)}
                      aria-label={showSignUpPassword ? 'Hide password' : 'Show password'}
                      className="p-1.5 text-[#5b403f] hover:text-[#171c25]"
                    >
                      {showSignUpPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="signup-confirm-password"
                      className="text-xs font-bold text-[#171c25]"
                    >
                      Confirm Password
                    </label>
                    {confirmPassword && (
                      <span
                        className={`text-[11px] font-semibold ${
                          confirmPassword === signUpPassword
                            ? 'text-[#00685f]'
                            : 'text-[#ba1a1a]'
                        }`}
                      >
                        {confirmPassword === signUpPassword ? 'Matches' : 'Does not match'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                    <Lock className="w-4 h-4 text-[#5b403f] mr-2 shrink-0" />
                    <input
                      id="signup-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={e => {
                        setConfirmPassword(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Re-enter your password"
                      className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(prev => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                      className="p-1.5 text-[#5b403f] hover:text-[#171c25]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Date of Birth (Hard 18+ Gate) */}
              <div className="pt-2 border-t border-[#dee2f0] space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#171c25]">
                    Date of Birth (18+ Required)
                  </label>
                  <span
                    className={`text-[11px] font-bold ${
                      ageCheck.isEligible ? 'text-[#00685f]' : 'text-[#ba1a1a]'
                    }`}
                  >
                    {ageCheck.isEligible ? `Age ${ageCheck.age}` : 'Must be 18+'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={1}
                    max={12}
                    placeholder="MM"
                    aria-label="Birth month"
                    value={month}
                    onChange={e => setMonth(e.target.value)}
                    className="h-11 bg-[#f0f3ff] px-2 rounded-xl text-xs text-center font-semibold border border-[#dee2f0] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  />
                  <input
                    type="number"
                    min={1}
                    max={31}
                    placeholder="DD"
                    aria-label="Birth day"
                    value={day}
                    onChange={e => setDay(e.target.value)}
                    className="h-11 bg-[#f0f3ff] px-2 rounded-xl text-xs text-center font-semibold border border-[#dee2f0] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  />
                  <input
                    type="number"
                    min={1920}
                    max={2026}
                    placeholder="YYYY"
                    aria-label="Birth year"
                    value={year}
                    onChange={e => setYear(e.target.value)}
                    className="h-11 bg-[#f0f3ff] px-2 rounded-xl text-xs text-center font-semibold border border-[#dee2f0] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  />
                </div>

                {!ageCheck.isEligible && (
                  <p className="text-[11px] text-[#ba1a1a] font-medium pt-0.5">
                    {ageCheck.reason}
                  </p>
                )}
              </div>

              {/* Simple Profile Fields: Location & Bio */}
              <div className="pt-2 border-t border-[#dee2f0] space-y-3">
                <div className="space-y-1">
                  <label htmlFor="signup-location" className="text-xs font-bold text-[#171c25] block">
                    Location / Neighborhood
                  </label>
                  <div className="flex items-center bg-[#f0f3ff] rounded-xl px-3 border border-[#dee2f0] focus-within:ring-2 focus-within:ring-[#b81029]/25">
                    <MapPin className="w-4 h-4 text-[#b81029] mr-2 shrink-0" />
                    <input
                      id="signup-location"
                      type="text"
                      value={neighborhood}
                      onChange={e => setNeighborhood(e.target.value)}
                      placeholder="e.g. West Village, NYC"
                      className="w-full h-11 bg-transparent text-sm text-[#171c25] placeholder:text-[#8c919d] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="signup-bio" className="text-xs font-bold text-[#171c25] block">
                    Short Bio
                  </label>
                  <textarea
                    id="signup-bio"
                    rows={2}
                    maxLength={180}
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    placeholder="A quick hello — save deeper interests for DM..."
                    className="w-full bg-[#f0f3ff] rounded-xl p-3 text-xs text-[#171c25] placeholder:text-[#8c919d] resize-none border border-[#dee2f0] focus:outline-none focus:ring-2 focus:ring-[#b81029]/25"
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Biometric Liveness Check (Compact Toggleable) */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#dee2f0] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      livenessResult.status === 'verified'
                        ? 'bg-[#eef7f6] text-[#008379]'
                        : 'bg-[#ffdad6] text-[#ba1a1a]'
                    }`}
                  >
                    {livenessResult.status === 'verified' ? (
                      <CheckCircle2 className="w-4.5 h-4.5" />
                    ) : (
                      <AlertOctagon className="w-4.5 h-4.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#171c25]">
                      3D Selfie-Liveness Verification
                    </div>
                    <p className="text-[11px] text-[#5b403f] truncate">
                      {livenessResult.status === 'verified'
                        ? `Verified (${livenessResult.faceMatchScore.toFixed(1)}% match)`
                        : 'Flagged for manual safety review'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLivenessPanel(prev => !prev)}
                  className="text-xs font-bold text-[#b81029] hover:underline shrink-0"
                >
                  {showLivenessPanel ? 'Hide' : 'Test Check'}
                </button>
              </div>

              {showLivenessPanel && (
                <div className="pt-2 border-t border-[#dee2f0] space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="aspect-square rounded-xl overflow-hidden bg-gray-100 border border-[#dee2f0] relative">
                      <img
                        src={primaryPhotoUrl}
                        alt="Primary biometric anchor"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[9px] px-1 py-0.5 text-center">
                        Primary Photo
                      </div>
                    </div>

                    <div className="aspect-square rounded-xl overflow-hidden bg-[#171c25] border border-[#dee2f0] relative flex items-center justify-center">
                      {livenessStage.startsWith('recording_') ? (
                        <div className="text-center text-white space-y-2 p-2">
                          <div className="w-8 h-8 rounded-full border-2 border-[#b81029] border-t-transparent animate-spin mx-auto" />
                          <div className="text-[10px] font-bold text-[#fdbce2]">
                            {livenessStage === 'recording_neutral' && 'Look Straight'}
                            {livenessStage === 'recording_left' && 'Turn Left'}
                            {livenessStage === 'recording_right' && 'Turn Right'}
                            {livenessStage === 'recording_smile' && 'Smile'}
                          </div>
                        </div>
                      ) : livenessStage === 'analyzing' ? (
                        <div className="text-center text-white space-y-1 p-2">
                          <Sparkles className="w-5 h-5 text-amber-400 mx-auto animate-pulse" />
                          <div className="text-[10px] font-bold">Analyzing 3D mesh...</div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 w-full h-full p-1">
                          {capturedFrames.map((f, i) => (
                            <div key={i} className="relative rounded-lg overflow-hidden bg-black/40">
                              <img
                                src={f.frame_url}
                                alt={f.angle}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setSimulationScenario('pass');
                        startLivenessFlow('pass');
                      }}
                      className={`py-2 px-1.5 rounded-xl border transition-all ${
                        simulationScenario === 'pass'
                          ? 'bg-[#008379] text-white border-[#00685f]'
                          : 'bg-[#f0f3ff] text-[#171c25] border-[#dee2f0]'
                      }`}
                    >
                      <Camera className="w-3 h-3 mx-auto mb-0.5" />
                      Pass Check
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSimulationScenario('mismatch');
                        startLivenessFlow('mismatch');
                      }}
                      className={`py-2 px-1.5 rounded-xl border transition-all ${
                        simulationScenario === 'mismatch'
                          ? 'bg-amber-600 text-white border-amber-700'
                          : 'bg-[#f0f3ff] text-[#171c25] border-[#dee2f0]'
                      }`}
                    >
                      Flag Review
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSimulationScenario('spoof');
                        startLivenessFlow('spoof');
                      }}
                      className={`py-2 px-1.5 rounded-xl border transition-all ${
                        simulationScenario === 'spoof'
                          ? 'bg-[#ba1a1a] text-white border-[#93000a]'
                          : 'bg-[#f0f3ff] text-[#171c25] border-[#dee2f0]'
                      }`}
                    >
                      2D Spoof
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Submit Sign Up Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-full bg-[#b81029] hover:bg-[#9c0d23] active:scale-[0.98] disabled:opacity-60 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>
                {isSubmitting
                  ? 'Creating account...'
                  : livenessResult.status === 'pending_review'
                  ? 'Sign Up & Submit for Review'
                  : 'Create Account & Sign In'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-center text-xs text-[#5b403f]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('sign_in')}
                className="font-bold text-[#b81029] hover:underline"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {/* Privacy Footnote */}
        <div className="text-center text-[11px] text-[#5b403f] flex items-center justify-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-[#008379] shrink-0" />
          <span>Passwords are salted and hashed locally. Exact location stays private.</span>
        </div>
      </div>
    </div>
  );
};
