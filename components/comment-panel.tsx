'use client';

import { useEffect, useRef } from 'react';
import { Comment, UserType } from '@/types';
import { CommentCard } from './comment-card';

interface CommentPanelProps {
  isOpen: boolean;
  comments: Comment[];
  currentUser: { name: string; type: UserType };
  onClose: () => void;
  onDeleteComment: (comment: Comment) => void;
  onExport?: () => void;
  isLoading: boolean;
  highlightedCommentId: string | null;
  onCommentHover: (commentId: string | null) => void;
}

/**
 * Comments panel, in the suite's dark mode. Desktop: a side rail. Mobile: a full-screen sheet.
 */
export function CommentPanel({
  isOpen,
  comments,
  currentUser,
  onClose,
  onDeleteComment,
  onExport,
  isLoading,
  highlightedCommentId,
  onCommentHover,
}: CommentPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const highlightedRef = useRef<HTMLDivElement>(null);

  // Scroll to highlighted comment
  useEffect(() => {
    if (highlightedCommentId && highlightedRef.current) {
      highlightedRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [highlightedCommentId]);

  // Check if user can delete a comment
  const canDeleteComment = (comment: Comment): boolean => {
    if (currentUser.type === 'admin') return true;
    return comment.authorName === currentUser.name;
  };

  // Check if comment is own
  const isOwnComment = (comment: Comment): boolean => {
    return comment.authorName === currentUser.name;
  };

  if (!isOpen) return null;

  const list = (interactive: boolean) => (
    <div className="flex-1 overflow-y-auto p-4 space-y-3">
      {isLoading ? (
        <div className="flex items-center justify-center py-8" role="status" aria-label="Loading comments">
          <span className="spinner" />
        </div>
      ) : comments.length === 0 ? (
        <div className="py-10 px-2">
          <p className="text-[14px] leading-5 font-semibold text-ink mb-1">No comments yet</p>
          <p className="text-[13px] leading-[18px] font-light text-body">
            Click anything in the prototype to pin a comment to it. Give feedback, ask a question or leave a note.
          </p>
        </div>
      ) : (
        comments.map((comment, index) => (
          <div
            key={comment.id}
            ref={interactive && comment.id === highlightedCommentId ? highlightedRef : null}
          >
            <CommentCard
              comment={comment}
              number={index + 1}
              canDelete={canDeleteComment(comment)}
              isOwnComment={isOwnComment(comment)}
              onDelete={() => onDeleteComment(comment)}
              onHover={interactive ? () => onCommentHover(comment.id) : () => {}}
              onHoverEnd={interactive ? () => onCommentHover(null) : () => {}}
              isHighlighted={interactive && comment.id === highlightedCommentId}
            />
          </div>
        ))
      )}
    </div>
  );

  const header = (
    <div className="flex items-center justify-between px-4 h-12 border-b border-rule flex-none">
      <h2 className="text-[17px] leading-6 font-semibold tracking-[-0.04em] text-ink">
        Comments <span className="text-muted font-normal tabular-nums">{comments.length}</span>
      </h2>
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 -mr-1.5 rounded-full text-body hover:text-ink transition-colors"
        aria-label="Close comments"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );

  const footer = currentUser.type === 'admin' && onExport && comments.length > 0 && (
    <div className="p-4 border-t border-rule flex-none">
      <button type="button" onClick={onExport} className="btn w-full">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        Export comments
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside
        ref={panelRef}
        className="hidden md:flex flex-col w-80 bg-rail border-l border-rule"
        aria-label="Comments"
      >
        {header}
        {list(true)}
        {footer}
      </aside>

      {/* Mobile sheet */}
      <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Comments">
        <div className="absolute inset-0 bg-black/60" onClick={onClose} />
        <div className="absolute inset-0 bg-rail flex flex-col">
          {header}
          {list(false)}
          {footer}
        </div>
      </div>
    </>
  );
}
