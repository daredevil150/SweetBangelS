import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  Camera,
  Image as ImageIcon,
  UserX,
  UserCheck,
  Clock,
  ChevronRight,
  Sparkles,
  ArrowLeft,
  FileText,
  AlertOctagon,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Ban,
  MessageSquare,
  Lock,
} from 'lucide-react';
import { LivenessSubmission, PhotoModerationRecord, Report, User } from '../types';

type AdminTab = 'verifications' | 'photos' | 'reports' | 'audit_log';

export const AdminModerationDashboard: React.FC = () => {
  const {
    livenessSubmissions,
    photoModerations,
    reports,
    auditLog,
    users,
    chats,
    messages,
    approveVerification,
    rejectVerification,
    approvePhoto,
    rejectPhoto,
    warnUser,
    suspendUser,
    banUser,
    restoreUser,
    resolveReport,
    dismissReport,
    setActiveScreen,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('verifications');

  // Selected submission ID (derived live from livenessSubmissions so status stays fresh)
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(
    livenessSubmissions.find(s => s.status === 'pending')?.id || livenessSubmissions[0]?.id || null
  );
  const selectedSubmission: LivenessSubmission | null =
    livenessSubmissions.find(s => s.id === selectedSubmissionId) || livenessSubmissions[0] || null;

  // User moderation modal state (derived live by ID)
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const actionUserModal: User | null = actionUserId
    ? users.find(u => u.id === actionUserId) || null
    : null;
  const [actionType, setActionType] = useState<'warn' | 'suspend' | 'ban'>('warn');
  const [actionReason, setActionReason] = useState('');
  const [suspendDays, setSuspendDays] = useState(7);

  // Evidence message inspector modal
  const [evidenceModalReport, setEvidenceModalReport] = useState<Report | null>(null);

  // Counts for pending queues
  const pendingVerificationsCount = livenessSubmissions.filter(s => s.status === 'pending').length;
  const pendingPhotosCount = photoModerations.filter(p => p.status === 'flagged_borderline').length;
  const pendingReportsCount = reports.filter(r => r.status === 'pending' || r.status === 'investigating').length;

  const handleApplyUserAction = () => {
    if (!actionUserModal) return;
    const reason = actionReason.trim() || 'Safety policy violation';

    if (actionType === 'warn') {
      warnUser(actionUserModal.id, reason);
    } else if (actionType === 'suspend') {
      suspendUser(actionUserModal.id, suspendDays, reason);
    } else if (actionType === 'ban') {
      banUser(actionUserModal.id, reason);
    }

    setActionUserId(null);
    setActionReason('');
  };

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 pt-4 pb-28 space-y-6">
      {/* Top Bar with Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveScreen('browse')}
            className="p-2 rounded-xl bg-white border border-[#dee2f0] text-[#171c25] hover:bg-[#f0f3ff] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#00685f]">
                Safety Operations Desk
              </span>
            </div>
            <h1 className="text-2xl font-black text-[#171c25] tracking-tight">
              Admin Moderation Center
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#ba1a1a]/10 text-[#ba1a1a] text-xs font-bold flex items-center gap-1.5 border border-[#ba1a1a]/20">
            <ShieldAlert className="w-3.5 h-3.5" />
            {pendingVerificationsCount + pendingPhotosCount + pendingReportsCount} Queued
          </span>
        </div>
      </div>

      {/* Overview Stats Bento */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setActiveTab('verifications')}
          className={`p-3.5 rounded-2xl text-left border transition-all ${
            activeTab === 'verifications'
              ? 'bg-white border-[#b81029] ring-2 ring-[#b81029]/20 shadow-sm'
              : 'bg-white/80 border-[#dee2f0] hover:bg-white'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-[#5b403f]">Liveness Queue</span>
            <Camera className="w-4 h-4 text-[#b81029]" />
          </div>
          <div className="text-2xl font-black text-[#171c25]">{pendingVerificationsCount}</div>
          <div className="text-[11px] text-[#5b403f]">Biometric mismatches</div>
        </button>

        <button
          onClick={() => setActiveTab('photos')}
          className={`p-3.5 rounded-2xl text-left border transition-all ${
            activeTab === 'photos'
              ? 'bg-white border-[#00685f] ring-2 ring-[#00685f]/20 shadow-sm'
              : 'bg-white/80 border-[#dee2f0] hover:bg-white'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-[#5b403f]">Flagged Photos</span>
            <ImageIcon className="w-4 h-4 text-[#00685f]" />
          </div>
          <div className="text-2xl font-black text-[#171c25]">{pendingPhotosCount}</div>
          <div className="text-[11px] text-[#5b403f]">Borderline scans</div>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`p-3.5 rounded-2xl text-left border transition-all ${
            activeTab === 'reports'
              ? 'bg-white border-[#ba1a1a] ring-2 ring-[#ba1a1a]/20 shadow-sm'
              : 'bg-white/80 border-[#dee2f0] hover:bg-white'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-[#5b403f]">User Reports</span>
            <ShieldAlert className="w-4 h-4 text-[#ba1a1a]" />
          </div>
          <div className="text-2xl font-black text-[#171c25]">{pendingReportsCount}</div>
          <div className="text-[11px] text-[#5b403f]">With message evidence</div>
        </button>

        <button
          onClick={() => setActiveTab('audit_log')}
          className={`p-3.5 rounded-2xl text-left border transition-all ${
            activeTab === 'audit_log'
              ? 'bg-white border-[#345d9d] ring-2 ring-[#345d9d]/20 shadow-sm'
              : 'bg-white/80 border-[#dee2f0] hover:bg-white'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-[#5b403f]">Audit Log</span>
            <FileText className="w-4 h-4 text-[#345d9d]" />
          </div>
          <div className="text-2xl font-black text-[#171c25]">{auditLog.length}</div>
          <div className="text-[11px] text-[#5b403f]">Enforcement actions</div>
        </button>
      </div>

      {/* TAB 1: PENDING SELFIE LIVENESS & FACE MATCH QUEUE */}
      {activeTab === 'verifications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-extrabold text-[#171c25]">
                Biometric Liveness & Face-Match Review Queue
              </h2>
              <p className="text-xs text-[#5b403f]">
                Comparing multi-angle live video captures against primary profile photos. Mismatches block profile publishing.
              </p>
            </div>
            <span className="text-xs font-bold text-[#b81029] bg-[#ffdad6] px-2.5 py-1 rounded-full">
              Threshold: 75% Match Minimum
            </span>
          </div>

          {livenessSubmissions.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center space-y-2 border border-[#dee2f0]">
              <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="text-base font-bold text-[#171c25]">Queue Clear</div>
              <p className="text-xs text-[#5b403f]">All biometric verification submissions are resolved.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Left Column: Submissions List */}
              <div className="md:col-span-5 space-y-2">
                {livenessSubmissions.map(sub => (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSubmissionId(sub.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                      selectedSubmission?.id === sub.id
                        ? 'bg-white border-[#b81029] ring-2 ring-[#b81029]/20 shadow-xs'
                        : 'bg-white border-[#dee2f0] hover:bg-[#f8f9ff]'
                    }`}
                  >
                    <img
                      src={sub.primary_photo_url}
                      alt={sub.user_name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#dee2f0]"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#171c25] truncate">
                          {sub.user_name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            sub.status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : sub.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {sub.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#5b403f]">
                        <span>Match: {sub.face_match_score.toFixed(1)}%</span>
                        <span>•</span>
                        <span>Anti-spoof: {sub.anti_spoof_score.toFixed(1)}%</span>
                      </div>
                      <div className="text-[10px] text-[#b81029] truncate font-medium">
                        {sub.mismatch_reason || 'Manual review required'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Right Column: Detailed Side-by-Side Biometric Inspector */}
              {selectedSubmission && (
                <div className="md:col-span-7 bg-white rounded-3xl p-5 border border-[#dee2f0] shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#dee2f0]">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#171c25]">
                        Biometric Inspection: {selectedSubmission.user_name}
                      </h3>
                      <p className="text-[11px] text-[#5b403f]">
                        Submitted {selectedSubmission.submitted_at} · User ID: {selectedSubmission.user_id}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        selectedSubmission.face_match_score >= 75
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-[#ffdad6] text-[#ba1a1a]'
                      }`}
                    >
                      Face Match: {selectedSubmission.face_match_score.toFixed(1)}%
                    </span>
                  </div>

                  {/* Side-by-Side: Multi-Frame Capture vs Primary Photo */}
                  <div className="grid grid-cols-2 gap-3">
                    {/* Primary Photo */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-[#171c25] flex items-center justify-between">
                        <span>Primary Profile Photo</span>
                        <span className="text-[10px] text-[#00685f] font-semibold">Claimed Anchor</span>
                      </div>
                      <div className="aspect-3/4 rounded-2xl overflow-hidden border-2 border-[#dee2f0] bg-gray-100 relative">
                        <img
                          src={selectedSubmission.primary_photo_url}
                          alt="Primary Anchor"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] px-2 py-1 rounded-lg">
                          Anchor Facial Embeddings
                        </div>
                      </div>
                    </div>

                    {/* Live Video Captured Multi-Frames */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-[#171c25] flex items-center justify-between">
                        <span>Live Captured Video Frames</span>
                        <span className="text-[10px] text-[#b81029] font-semibold">
                          {selectedSubmission.frames.length} Biometric Angles
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 aspect-3/4">
                        {selectedSubmission.frames.map((f, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl overflow-hidden border border-[#dee2f0] bg-black/5 relative group"
                          >
                            <img
                              src={f.frame_url}
                              alt={f.angle}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[9px] px-1 py-0.5 text-center font-medium capitalize">
                              {f.angle.replace('_', ' ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Biometric Scores Breakdown Card */}
                  <div className="p-3.5 rounded-2xl bg-[#f0f3ff] space-y-2 border border-[#dee2f0]/60">
                    <div className="text-xs font-bold text-[#171c25] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#345d9d]" />
                      Biometric & Anti-Spoof Diagnostics
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white p-2 rounded-xl">
                        <span className="text-[10px] text-[#5b403f] block">Anti-Spoof Confidence</span>
                        <span
                          className={`font-bold ${
                            selectedSubmission.anti_spoof_score >= 80 ? 'text-emerald-700' : 'text-[#ba1a1a]'
                          }`}
                        >
                          {selectedSubmission.anti_spoof_score.toFixed(1)}% ({selectedSubmission.anti_spoof_score >= 80 ? 'Genuine 3D Face' : 'Spoof Risk'})
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-xl">
                        <span className="text-[10px] text-[#5b403f] block">Facial Vector Cosine Match</span>
                        <span
                          className={`font-bold ${
                            selectedSubmission.face_match_score >= 75 ? 'text-emerald-700' : 'text-[#ba1a1a]'
                          }`}
                        >
                          {selectedSubmission.face_match_score.toFixed(1)}% ({selectedSubmission.face_match_score >= 75 ? 'Matching Identity' : 'Mismatch Flagged'})
                        </span>
                      </div>
                    </div>
                    {selectedSubmission.mismatch_reason && (
                      <div className="text-[11px] text-[#ba1a1a] bg-white p-2 rounded-xl border border-red-100 flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{selectedSubmission.mismatch_reason}</span>
                      </div>
                    )}
                  </div>

                  {/* Operator Decisions */}
                  {selectedSubmission.status === 'pending' ? (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          rejectVerification(
                            selectedSubmission.id,
                            'Biometric mismatch: Live video frames do not match primary photo.'
                          )
                        }
                        className="flex-1 py-2.5 rounded-xl bg-[#ba1a1a]/10 hover:bg-[#ba1a1a]/20 text-[#ba1a1a] text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Reject & Request Retake
                      </button>
                      <button
                        type="button"
                        onClick={() => approveVerification(selectedSubmission.id)}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve & Publish Profile
                      </button>
                    </div>
                  ) : (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        selectedSubmission.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      {selectedSubmission.status === 'approved' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        Decision recorded: {selectedSubmission.status.toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FLAGGED PHOTO MODERATION QUEUE */}
      {activeTab === 'photos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-extrabold text-[#171c25]">
                Automated Content Moderation & Flagged Photo Queue
              </h2>
              <p className="text-xs text-[#5b403f]">
                Every photo uploaded is screened by content moderation filters. High-confidence explicit photos are auto-rejected; borderline photos are queued here.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {photoModerations.map(record => (
              <div
                key={record.id}
                className="bg-white rounded-2xl p-4 border border-[#dee2f0] shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="aspect-square rounded-xl overflow-hidden bg-gray-100 relative">
                    <img
                      src={record.photo_url}
                      alt={record.user_name}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-xs ${
                        record.status === 'approved'
                          ? 'bg-emerald-600 text-white'
                          : record.status === 'rejected'
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {record.status === 'flagged_borderline' ? 'BORDERLINE' : record.status.toUpperCase()}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#171c25]">{record.user_name}</div>
                    <div className="text-[10px] text-[#5b403f]">{record.moderated_at}</div>
                  </div>

                  {/* Category Confidence Breakdown */}
                  <div className="bg-[#f0f3ff] p-2 rounded-xl space-y-1 text-[11px]">
                    <div className="flex justify-between text-[#5b403f]">
                      <span>Explicit Nudity:</span>
                      <span className="font-bold text-[#171c25]">
                        {record.category_scores.explicit_nudity.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-[#5b403f]">
                      <span>Suggestive / Swimwear:</span>
                      <span className="font-bold text-[#ba1a1a]">
                        {record.category_scores.suggestive_borderline.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#ba1a1a] font-medium leading-tight">
                    {record.reason || 'Flagged for moderation check'}
                  </p>
                </div>

                {record.status === 'flagged_borderline' && (
                  <div className="flex gap-2 pt-2 border-t border-[#dee2f0]">
                    <button
                      onClick={() => rejectPhoto(record.id, 'Violates photo community guidelines.')}
                      className="flex-1 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 text-xs font-bold"
                    >
                      Reject & Remove
                    </button>
                    <button
                      onClick={() => approvePhoto(record.id)}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold"
                    >
                      Approve Photo
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: REPORTED USER QUEUE WITH MESSAGE EVIDENCE VIEWER */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-extrabold text-[#171c25]">
                Reported User Incidents & Message Evidence Viewer
              </h2>
              <p className="text-xs text-[#5b403f]">
                Inspect user reports with attached in-context chat transcripts, timestamps, and enforce safety actions.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {reports.map(rep => {
              const reporter = users.find(u => u.id === rep.reporter_id);
              const reported = users.find(u => u.id === rep.reported_user_id);
              const hasEvidence = rep.evidence_message_ids && rep.evidence_message_ids.length > 0;

              return (
                <div
                  key={rep.id}
                  className="bg-white rounded-2xl p-4 border border-[#dee2f0] shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center font-bold text-sm">
                        <AlertOctagon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#ba1a1a] uppercase tracking-wider">
                          Report ID #{rep.id.slice(-6)} · {rep.created_at}
                        </div>
                        <div className="text-sm font-extrabold text-[#171c25]">
                          {rep.reason}
                        </div>
                        <div className="text-xs text-[#5b403f]">
                          Reported by <span className="font-semibold">{reporter?.name || rep.reporter_id}</span> against{' '}
                          <span className="font-bold text-[#ba1a1a]">{reported?.name || rep.reported_user_id}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        rep.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rep.status === 'investigating'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {rep.status.toUpperCase()}
                    </span>
                  </div>

                  {rep.details && (
                    <div className="text-xs text-[#171c25] bg-[#f0f3ff] p-3 rounded-xl border border-[#dee2f0]/60">
                      <span className="font-bold text-[#5b403f] block mb-0.5">Reporter Statement:</span>
                      "{rep.details}"
                    </div>
                  )}

                  {/* Interactive Message Evidence Preview */}
                  {hasEvidence && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#171c25]">
                        <span className="flex items-center gap-1.5 text-[#ba1a1a]">
                          <MessageSquare className="w-3.5 h-3.5" />
                          Attached Message Evidence ({rep.evidence_message_ids.length} messages)
                        </span>
                        <button
                          onClick={() => setEvidenceModalReport(rep)}
                          className="text-[#345d9d] hover:underline font-bold text-[11px]"
                        >
                          Open Full Transcript Viewer →
                        </button>
                      </div>

                      <div className="bg-[#fff8f7] border border-[#ffdad6] rounded-xl p-2.5 space-y-1.5">
                        {rep.evidence_message_ids.map(msgId => {
                          const msg = messages.find(m => m.id === msgId);
                          return (
                            <div
                              key={msgId}
                              className="text-xs p-2 rounded-lg bg-white border border-[#ffdad6] flex items-center justify-between text-[#ba1a1a]"
                            >
                              <span className="font-semibold">"{msg?.body || 'Evidence message record'}"</span>
                              <span className="text-[10px] text-[#5b403f] ml-2 shrink-0">{msg?.sent_at || '1:12 PM'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {rep.action_taken && (
                    <div className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                      <span className="font-bold">Resolution Action:</span> {rep.action_taken}
                    </div>
                  )}

                  {/* Actions Strip */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#dee2f0]">
                    {reported && (
                      <button
                        onClick={() => {
                          setActionUserId(reported.id);
                          setActionReason(`Reported for: ${rep.reason}`);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#ba1a1a] hover:bg-[#93000a] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                      >
                        <Ban className="w-3.5 h-3.5" /> Take Enforcement Action
                      </button>
                    )}

                    {rep.status !== 'resolved' && (
                      <button
                        onClick={() => resolveReport(rep.id, 'User account investigated and sanctioned.')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                      </button>
                    )}

                    {rep.status !== 'dismissed' && (
                      <button
                        onClick={() => dismissReport(rep.id)}
                        className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#5b403f] text-xs font-bold"
                      >
                        Dismiss Report
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: USER BAN/SUSPEND ENFORCEMENT & AUDIT LOG */}
      {activeTab === 'audit_log' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-extrabold text-[#171c25]">
                Account Enforcement & Immutable Audit Log
              </h2>
              <p className="text-xs text-[#5b403f]">
                Real-time audit log of all moderation desk actions, suspensions, warnings, and liveness approvals.
              </p>
            </div>
          </div>

          {/* Quick Sanction Trigger */}
          <div className="bg-white rounded-2xl p-4 border border-[#dee2f0] shadow-xs space-y-3">
            <div className="text-xs font-bold text-[#171c25] flex items-center gap-1.5">
              <UserX className="w-4 h-4 text-[#ba1a1a]" /> Quick Account Enforcement
            </div>
            <div className="flex flex-wrap gap-2">
              {users.map(u => (
                <button
                  key={u.id}
                  onClick={() => setActionUserId(u.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    u.account_status === 'banned'
                      ? 'bg-red-100 text-red-800 border-red-200'
                      : u.account_status === 'suspended'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-[#f0f3ff] text-[#171c25] border-[#dee2f0] hover:bg-[#e4e8f6]'
                  }`}
                >
                  <span>{u.name}</span>
                  <span className="text-[10px] opacity-70">({u.account_status})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Audit Log Stream */}
          <div className="bg-white rounded-2xl border border-[#dee2f0] overflow-hidden shadow-xs">
            <div className="p-3 bg-[#f8f9ff] border-b border-[#dee2f0] flex items-center justify-between">
              <span className="text-xs font-bold text-[#171c25]">Enforcement Audit Stream</span>
              <span className="text-[11px] text-[#5b403f]">{auditLog.length} recorded events</span>
            </div>

            <div className="divide-y divide-[#dee2f0]">
              {auditLog.map(entry => (
                <div key={entry.id} className="p-3.5 space-y-1 hover:bg-[#f8f9ff]/60 transition-colors">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          entry.action_type === 'ban_user'
                            ? 'bg-red-600 text-white'
                            : entry.action_type === 'suspend_user'
                            ? 'bg-amber-500 text-white'
                            : entry.action_type === 'warn_user'
                            ? 'bg-amber-100 text-amber-800'
                            : entry.action_type === 'approve_verification'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#345d9d] text-white'
                        }`}
                      >
                        {entry.action_type.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="font-bold text-[#171c25]">
                        Target: {entry.target_user_name}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#5b403f]">{entry.timestamp}</span>
                  </div>
                  <div className="text-xs text-[#5b403f]">{entry.reason}</div>
                  {entry.notes && (
                    <div className="text-[11px] text-[#345d9d] italic bg-[#f0f3ff] px-2 py-1 rounded-lg inline-block">
                      Note: {entry.notes}
                    </div>
                  )}
                  <div className="text-[10px] text-gray-400">Moderator: {entry.admin_name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* USER SANCTION MODAL */}
      {actionUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-[#dee2f0]">
              <div className="flex items-center gap-2 text-[#ba1a1a]">
                <Ban className="w-5 h-5" />
                <h3 className="text-base font-bold">Safety Action: {actionUserModal.name}</h3>
              </div>
              <button
                onClick={() => setActionUserId(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-[#5b403f]"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Action Type Picker */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#171c25]">Sanction Level</label>
                <div className="grid grid-cols-3 gap-1 bg-[#f0f3ff] p-1 rounded-xl text-xs font-bold">
                  <button
                    onClick={() => setActionType('warn')}
                    className={`py-2 rounded-lg transition-all ${
                      actionType === 'warn' ? 'bg-amber-500 text-white shadow-xs' : 'text-[#5b403f]'
                    }`}
                  >
                    Issue Warning
                  </button>
                  <button
                    onClick={() => setActionType('suspend')}
                    className={`py-2 rounded-lg transition-all ${
                      actionType === 'suspend' ? 'bg-orange-600 text-white shadow-xs' : 'text-[#5b403f]'
                    }`}
                  >
                    Suspend ({suspendDays}d)
                  </button>
                  <button
                    onClick={() => setActionType('ban')}
                    className={`py-2 rounded-lg transition-all ${
                      actionType === 'ban' ? 'bg-red-700 text-white shadow-xs' : 'text-[#5b403f]'
                    }`}
                  >
                    Permanent Ban
                  </button>
                </div>
              </div>

              {actionType === 'suspend' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#171c25]">Suspension Duration</label>
                  <select
                    value={suspendDays}
                    onChange={e => setSuspendDays(Number(e.target.value))}
                    className="w-full bg-[#f0f3ff] rounded-xl p-2 text-xs font-semibold text-[#171c25]"
                  >
                    <option value={1}>24 Hours Cooling Period</option>
                    <option value={7}>7 Days Account Suspension</option>
                    <option value={30}>30 Days Extended Freeze</option>
                  </select>
                </div>
              )}

              {/* Reason */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#171c25]">Policy Violation Reason</label>
                <textarea
                  rows={3}
                  value={actionReason}
                  onChange={e => setActionReason(e.target.value)}
                  placeholder="State the explicit safety policy violated..."
                  className="w-full bg-[#f0f3ff] rounded-xl p-2.5 text-xs text-[#171c25] focus:outline-none border border-[#dee2f0]"
                />
              </div>

              {/* Current Status & Restore Button */}
              {actionUserModal.account_status !== 'active' && (
                <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-[#5b403f]">
                    Currently: <strong>{actionUserModal.account_status}</strong>
                  </span>
                  <button
                    onClick={() => {
                      restoreUser(actionUserModal.id);
                      setActionUserId(null);
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                  >
                    Restore Account
                  </button>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setActionUserId(null)}
                  className="flex-1 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#171c25]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApplyUserAction}
                  className="flex-1 py-2.5 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-xs font-bold text-white shadow-md"
                >
                  Execute Sanction
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL MESSAGE EVIDENCE VIEWER MODAL */}
      {evidenceModalReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-lg w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in zoom-in-95 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#dee2f0]">
              <div className="flex items-center gap-2 text-[#ba1a1a]">
                <MessageSquare className="w-5 h-5" />
                <h3 className="text-base font-bold">Evidence Transcript Viewer</h3>
              </div>
              <button
                onClick={() => setEvidenceModalReport(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-[#5b403f]"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-[#5b403f]">
              Displaying chronological message log with reported evidence flags highlighted in high-contrast safety warning blocks.
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-[#f0f3ff] border border-[#dee2f0]">
              {(() => {
                const relevantChatIds = new Set<string>();
                chats.forEach(c => {
                  const betweenParties =
                    (c.user_a_id === evidenceModalReport.reporter_id &&
                      c.user_b_id === evidenceModalReport.reported_user_id) ||
                    (c.user_b_id === evidenceModalReport.reporter_id &&
                      c.user_a_id === evidenceModalReport.reported_user_id);
                  if (betweenParties) relevantChatIds.add(c.id);
                });
                messages.forEach(m => {
                  if (evidenceModalReport.evidence_message_ids.includes(m.id)) {
                    relevantChatIds.add(m.chat_id);
                  }
                });
                const scopedMessages = messages.filter(m => relevantChatIds.has(m.chat_id));

                if (scopedMessages.length === 0) {
                  return (
                    <div className="p-4 text-center text-xs text-[#5b403f]">
                      No chat messages found for this report.
                    </div>
                  );
                }

                return scopedMessages.map(m => {
                  const isFlagged = evidenceModalReport.evidence_message_ids.includes(m.id);
                  const sender = users.find(u => u.id === m.sender_id);

                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl transition-all space-y-1 ${
                        isFlagged
                          ? 'bg-[#ffdad6] border-2 border-[#ba1a1a] text-[#93000a] shadow-xs'
                          : 'bg-white border border-[#dee2f0] text-[#171c25]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="flex items-center gap-1.5">
                          {sender?.name || m.sender_id}
                          {isFlagged && (
                            <span className="bg-[#ba1a1a] text-white px-1.5 py-0.2 rounded text-[9px]">
                              REPORTED EVIDENCE
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-gray-500">{m.sent_at}</span>
                      </div>
                      <div className="text-xs">{m.body}</div>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setEvidenceModalReport(null)}
                className="w-full py-2.5 rounded-full bg-[#171c25] text-white text-xs font-bold"
              >
                Close Transcript
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
