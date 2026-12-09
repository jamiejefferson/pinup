'use client';

import { Comment } from '@/types';

interface CommentCardProps {
  comment: Comment;
  number: number;
  canDelete: boolean;
  isOwnComment: boolean;
  onDelete: () => void;
  onHover: () => void;
  onHoverEnd: () => void;
  isHighlighted: boolean;
}

const DEVICE_LABEL: Record<string, string> = {
  mobile: 'Mobile',
  tablet: 'Tablet',
  desktop: 'Desktop',
};

/**
 * One comment in the panel. The number matches the dot pinned on the prototype.
 */
export function CommentCard({
  comment,
  number,
  canDelete,
  isOwnComment,
  onDelete,
  onHover,
  onHoverEnd,
  isHighlighted,
}: CommentCardProps) {
  return (
    <div
      className={`card transition-colors ${isHighlighted ? '!border-ink' : ''}`}
      onMouseEnter={onHover}
      onMouseLeave={onHoverEnd}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-5 h-5 flex-none rounded-full bg-accent text-white text-[11px] font-semibold flex items-center justify-center tabular-nums"
            aria-label={`Comment ${number}`}
          >
            {number}
          </span>
          <span className="text-[14px] leading-5 font-semibold text-ink truncate">{comment.authorName}</span>
          {isOwnComment && <span className="pill pill-outline">You</span>}
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="p-1 -m-1 rounded-full text-muted hover:text-ink transition-colors"
            aria-label={`Delete comment ${number}`}
            title="Delete comment"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      <p className="text-[14px] leading-5 font-light text-ink whitespace-pre-wrap break-words mb-2">
        {comment.text}
      </p>

      <div className="flex items-center gap-2 text-[12px] leading-4 text-muted min-w-0">
        <span className="font-mono truncate" title={comment.elementSelector}>
          {comment.elementSelector}
        </span>
        {DEVICE_LABEL[comment.deviceType] && (
          <span className="flex-none">· {DEVICE_LABEL[comment.deviceType]}</span>
        )}
      </div>
    </div>
  );
}
