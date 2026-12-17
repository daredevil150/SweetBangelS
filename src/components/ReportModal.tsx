import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ShieldAlert, Ban, AlertTriangle, Check, X } from 'lucide-react';
import { User } from '../types';

interface ReportModalProps {
  targetUser: User;
  onClose: () => void;
  availableEvidenceMessages?: { id: string; body: string; sent_at: string }[];
}

export const ReportModal: React.FC<ReportModalProps> = ({
  targetUser,
  onClose,
  availableEvidenceMessages = [],
}) => {
  const { reportUser, blockUser, showToast } = useApp();
  const [selectedReason, setSelectedReason] = useState('Harassment or inappropriate behavior');
  const [selectedEvidenceIds, setSelectedEvidenceIds] = useState<string[]>([]);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);

  const reasons = [
    'Harassment or inappropriate behavior',
    'Catfishing or fake identity / photos',
    'Solicitation or commercial spam',
    'Underage user suspicion',
    'Unsolicited explicit content',
    'Other safety concern',
  ];

  const handleToggleEvidence = (id: string) => {
    if (selectedEvidenceIds.includes(id)) {
      setSelectedEvidenceIds(selectedEvidenceIds.filter(i => i !== id));
    } else {
      setSelectedEvidenceIds([...selectedEvidenceIds, id]);
    }
  };

  const handleSubmitReport = () => {
    reportUser(targetUser.id, selectedReason, selectedEvidenceIds, details);
    if (alsoBlock) {
      blockUser(targetUser.id);
    }
    showToast(`Report filed for ${targetUser.name}. Thank you for safeguarding our community.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-[#dee2f0] animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-[#dee2f0]">
          <div className="flex items-center gap-2 text-[#ba1a1a]">
            <ShieldAlert className="w-5 h-5" />
            <h3 className="text-base font-bold">Report & Safeguard</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 text-[#5b403f]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#5b403f]">
          We take reports seriously. All evidence is reviewed within minutes by our 24/7 human safety moderation desk.
        </p>

        {/* Target info */}
        <div className="p-3 rounded-xl bg-[#f0f3ff] flex items-center gap-3">
          <img
            src={targetUser.verification_selfie_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
            alt={targetUser.name}
            className="w-10 h-10 rounded-full object-cover shrink-0"
          />
          <div>
            <div className="text-sm font-bold text-[#171c25]">{targetUser.name}</div>
            <div className="text-[11px] text-[#5b403f]">ID: {targetUser.id}</div>
          </div>
        </div>

        {/* Reason Select */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#171c25]">Reason for Report</label>
          <div className="space-y-1.5">
            {reasons.map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedReason(r)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  selectedReason === r
                    ? 'bg-[#ba1a1a] text-white font-bold shadow-xs'
                    : 'bg-[#f0f3ff] text-[#171c25] hover:bg-[#e4e8f6]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Evidence message selection if available */}
        {availableEvidenceMessages.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#171c25]">Attach Evidence Messages (Optional)</label>
            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-xl bg-[#f0f3ff] border border-[#dee2f0]">
              {availableEvidenceMessages.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleToggleEvidence(m.id)}
                  className={`w-full text-left p-2 rounded-lg text-[11px] flex items-start justify-between gap-2 ${
                    selectedEvidenceIds.includes(m.id) ? 'bg-[#ffdad6] text-[#93000a] font-semibold' : 'bg-white text-[#171c25]'
                  }`}
                >
                  <span className="truncate">"{m.body}"</span>
                  <span className="shrink-0 text-[10px] text-[#5b403f]">{m.sent_at}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Additional Details */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#171c25]">Additional Context</label>
          <textarea
            rows={2}
            value={details}
            onChange={e => setDetails(e.target.value)}
            placeholder="Help our safety team understand what occurred..."
            className="w-full bg-[#f0f3ff] rounded-xl p-2.5 text-xs text-[#171c25] resize-none focus:outline-none border border-[#dee2f0]"
          />
        </div>

        {/* Also block checkbox */}
        <label className="flex items-center gap-2 p-2 rounded-xl bg-[#e9eefc] cursor-pointer">
          <input
            type="checkbox"
            checked={alsoBlock}
            onChange={e => setAlsoBlock(e.target.checked)}
            className="accent-[#ba1a1a] w-4 h-4 rounded"
          />
          <span className="text-xs font-semibold text-[#171c25]">
            Permanently block {targetUser.name} from contacting me
          </span>
        </label>

        {/* Action buttons */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-[#171c25] text-xs font-bold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmitReport}
            className="flex-1 py-2.5 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white text-xs font-bold shadow-md"
          >
            Submit Report
          </button>
        </div>
      </div>
    </div>
  );
};
