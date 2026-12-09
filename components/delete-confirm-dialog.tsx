'use client';

import { useEffect, useState } from 'react';
import { Comment } from '@/types';

interface DeleteConfirmDialogProps {
  isOpen: boolean;
  comment: Comment | null;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Dark themed confirmation dialog for deleting a comment
 */
export function DeleteConfirmDialog({
  isOpen,
  comment,
  onClose,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  // Reset state when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setIsDeleting(false);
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

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen || !comment) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <div
        className="relative w-full max-w-sm bg-surface border border-rule rounded-[16px] p-6"
        style={{ boxShadow: 'var(--shadow-float)' }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-description"
      >
        <h2 id="dialog-title" className="text-[17px] leading-6 font-semibold tracking-[-0.04em] text-ink">
          Delete this comment?
        </h2>
        <p id="dialog-description" className="text-[13px] leading-[18px] font-light text-body mt-1 mb-4">
          It goes for everyone, and it cannot be brought back.
        </p>

        <blockquote className="border-l-2 border-rule pl-[14px] mb-5">
          <p className="text-[14px] leading-5 font-light text-body">
            {comment.text.length > 140 ? comment.text.slice(0, 140) + '…' : comment.text}
          </p>
          <p className="text-[12px] leading-4 text-muted mt-1">{comment.authorName}</p>
        </blockquote>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={isDeleting} className="btn btn-quiet">
            Cancel
          </button>
          <button type="button" onClick={handleConfirm} disabled={isDeleting} className="btn">
            {isDeleting ? (
              <>
                <span className="spin" aria-hidden="true" />
                Deleting
              </>
            ) : (
              'Delete comment'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
