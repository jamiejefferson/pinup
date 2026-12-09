'use client';

import { useState, useEffect, useRef } from 'react';

interface AddCommentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (text: string) => void;
  elementSelector: string;
  elementText: string;
}

/**
 * Dark themed modal for adding a new comment
 */
export function AddCommentModal({
  isOpen,
  onClose,
  onSubmit,
  elementSelector,
  elementText,
}: AddCommentModalProps) {
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Focus textarea when modal opens
  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isOpen]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setText('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSubmit(text.trim());
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <div
        className="relative w-full max-w-md bg-surface border border-rule rounded-[16px] p-6"
        style={{ boxShadow: 'var(--shadow-float)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="modal-title" className="text-[17px] leading-6 font-semibold tracking-[-0.04em] text-ink">
            Add a comment
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -mr-1.5 rounded-full text-body hover:text-ink transition-colors"
            aria-label="Close"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 p-3 bg-zone rounded-[12px]">
          <p className="text-[12px] leading-4 font-semibold text-muted mb-1">Pinned to</p>
          <p className="text-[12px] leading-4 text-body font-mono truncate" title={elementSelector}>
            {elementSelector}
          </p>
          {elementText && (
            <p className="text-[13px] leading-[18px] font-light text-body truncate mt-2">
              &ldquo;{elementText.slice(0, 80)}{elementText.length > 80 ? '…' : ''}&rdquo;
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="comment-text" className="field-label">Your comment</label>
          <textarea
            id="comment-text"
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What would you change, keep or ask about?"
            rows={4}
            maxLength={5000}
            className="field !max-w-none mb-5"
            required
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-quiet">
              Cancel
            </button>
            <button type="submit" disabled={!text.trim() || isSubmitting} className="btn btn-primary">
              {isSubmitting ? (
                <>
                  <span className="spin" aria-hidden="true" />
                  Posting your comment
                </>
              ) : (
                'Post comment'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
