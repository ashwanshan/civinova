import React from 'react';
import { AlertTriangle, ThumbsUp, PlusCircle, X, MapPin } from 'lucide-react';

export interface DuplicateModalData {
  existingId: string;
  similarityPercentage: number;
  title: string;
  description: string;
  location: string;
  status: string;
}

interface DuplicateDetectionModalProps {
  isOpen: boolean;
  duplicateData: DuplicateModalData | null;
  onSupportExisting: (existingId: string) => void;
  onSubmitAsNew: () => void;
  onCancel: () => void;
}

export const DuplicateDetectionModal: React.FC<DuplicateDetectionModalProps> = ({
  isOpen,
  duplicateData,
  onSupportExisting,
  onSubmitAsNew,
  onCancel,
}) => {
  if (!isOpen || !duplicateData) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-md max-w-lg w-full shadow-2xl border border-slate-300 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Tricolor Accent Line */}
        <div className="flex h-1 w-full shrink-0">
          <div className="bg-[#FF9933] flex-1"></div>
          <div className="bg-white flex-1"></div>
          <div className="bg-[#138808] flex-1"></div>
        </div>

        {/* Modal Header */}
        <div className="bg-amber-50 p-4 border-b border-amber-200 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 leading-tight">
                Similar Challenge Already Registered
              </h3>
              <p className="text-[11px] text-amber-800">
                AI detected an active challenge with {duplicateData.similarityPercentage}% similarity
              </p>
            </div>
          </div>

          <button
            onClick={onCancel}
            className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-600 leading-relaxed">
            A challenge matching your description is already active in the state innovation registry. Supporting the existing challenge raises its administrative priority and mobilizes faster university and CSR deployment.
          </p>

          {/* Existing Challenge Preview Box */}
          <div className="rounded border border-amber-300 bg-amber-50/50 p-4 space-y-2 border-t-2 border-t-amber-600">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[#006837] font-bold text-xs">
                {duplicateData.existingId}
              </span>
              <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-200 text-amber-900">
                {duplicateData.similarityPercentage}% Match
              </span>
            </div>

            <h4 className="font-bold text-slate-900 text-xs">
              {duplicateData.title}
            </h4>

            <p className="text-slate-600 text-[11px] line-clamp-2">
              "{duplicateData.description}"
            </p>

            <div className="flex items-center justify-between pt-2 border-t border-amber-200 text-[11px] text-slate-600">
              <span className="flex items-center space-x-1">
                <MapPin className="w-3 h-3 text-[#006837]" />
                <span>{duplicateData.location}</span>
              </span>
              <span>
                Status: <strong className="text-[#0b3c5d]">{duplicateData.status}</strong>
              </span>
            </div>
          </div>

          {/* Action Options */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => onSupportExisting(duplicateData.existingId)}
              className="flex-1 py-2 px-3 rounded bg-[#006837] hover:bg-[#00522b] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition cursor-pointer"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>Support Existing Challenge</span>
            </button>

            <button
              onClick={onSubmitAsNew}
              className="py-2 px-3 rounded bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-300 flex items-center justify-center space-x-1 transition cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Submit as New Challenge</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
