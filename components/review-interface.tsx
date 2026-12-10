'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProjectVersion, Comment, ElementClickData, AuthSession } from '@/types';
import type { PublicProject } from '@/types/project';
import { TopBar } from './top-bar';
import { PrototypeFrame } from './prototype-frame';
import { CommentPanel } from './comment-panel';
import { AddCommentModal } from './add-comment-modal';
import { DeleteConfirmDialog } from './delete-confirm-dialog';

interface ReviewInterfaceProps {
  project: PublicProject;
  currentVersion: ProjectVersion;
  session: AuthSession;
}

/**
 * Main review interface combining all components
 */
export function ReviewInterface({
  project,
  currentVersion,
  session,
}: ReviewInterfaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // When the bar is hidden, the client link shows the prototype on its own for
  // everyone, admins included, so an admin sees what clients see. The admin
  // "Open the review" button adds ?review=admin to bring the bar back.
  const adminReview = session.userType === 'admin' && searchParams.get('review') === 'admin';
  const showToolbar = project.showClientToolbar || adminReview;
  
  // State
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewportSize, setViewportSize] = useState({ width: 1440, height: 900 });
  
  // Modal state
  const [clickData, setClickData] = useState<ElementClickData | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteComment, setDeleteComment] = useState<Comment | null>(null);
  
  // Shown when posting, deleting or exporting fails, so a failure is never silent
  const [actionError, setActionError] = useState<string | null>(null);

  // Highlighted comment (when hovering in panel)
  const [highlightedCommentId, setHighlightedCommentId] = useState<string | null>(null);
  const highlightTimer = useRef<number | null>(null);

  // Fetch comments
  const fetchComments = useCallback(async () => {
    if (!showToolbar) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const response = await fetch(
        `/api/comments?projectId=${project.id}&versionId=${currentVersion.id}`
      );
      if (!response.ok) {
        throw new Error(`Failed to fetch comments: ${response.status}`);
      }
      const data = await response.json();
      if (data.comments) {
        setComments(data.comments);
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setIsLoading(false);
    }
  }, [project.id, currentVersion.id, showToolbar]);

  // Load comments on mount and version change
  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Track viewport size
  useEffect(() => {
    const updateViewport = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // Handle version change
  const handleVersionChange = (versionId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('version', versionId);
    router.push(`/${project.id}?${params.toString()}`);
  };

  // Handle element click in prototype
  const handleElementClick = (data: ElementClickData) => {
    setClickData(data);
    setIsAddModalOpen(true);
  };

  // Handle add comment
  const handleAddComment = async (text: string) => {
    if (!clickData) return;

    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          versionId: currentVersion.id,
          text,
          elementSelector: clickData.selector,
          elementText: clickData.elementText,
          clickX: clickData.clickX,
          clickY: clickData.clickY,
          viewportWidth: clickData.viewportWidth,
          viewportHeight: clickData.viewportHeight,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to add comment: ${response.status}`);
      }
      await fetchComments();
      setIsAddModalOpen(false);
      setClickData(null);
      setActionError(null);
      // Auto-open panel after adding comment
      setIsPanelOpen(true);
    } catch (error) {
      console.error('Failed to add comment:', error);
      setActionError('PinUp could not save your comment. Check your connection and post it again.');
    }
  };

  // Handle delete comment
  const handleDeleteComment = async (id: string) => {
    try {
      const response = await fetch(`/api/comments/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete comment: ${response.status}`);
      }
      await fetchComments();
      setDeleteComment(null);
      setActionError(null);
    } catch (error) {
      console.error('Failed to delete comment:', error);
      setDeleteComment(null);
      setActionError('PinUp could not delete that comment. Try again in a moment.');
    }
  };

  // Handle export - downloads as a dated markdown file
  const handleExport = async () => {
    try {
      const response = await fetch(
        `/api/export?projectId=${project.id}&versionId=${currentVersion.id}`
      );
      if (!response.ok) {
        throw new Error(`Failed to export: ${response.status}`);
      }
      const text = await response.text();
      
      // Generate dated filename
      const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const filename = `pinup-${project.id}-${currentVersion.id}-${date}.md`;
      
      // Create blob and download link
      const blob = new Blob([text], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      
      // Create temporary link and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export:', error);
      setActionError('PinUp could not export the comments. Try again in a moment.');
    }
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push(`/${project.id}/login`);
      router.refresh();
    } catch (error) {
      console.error('Failed to logout:', error);
    }
  };

  // Handle dot click - scroll to comment in panel
  const handleDotClick = (commentId: string) => {
    setHighlightedCommentId(commentId);
    if (!isPanelOpen) {
      setIsPanelOpen(true);
    }
    // Clear highlight after animation
    if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlightedCommentId(null), 2000);
  };

  useEffect(() => () => {
    if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
  }, []);

  // Client link with the toolbar hidden: the prototype on its own, no comment layer
  if (!showToolbar) {
    return (
      <div className="theme-dark h-screen flex">
        <PrototypeFrame
          url={currentVersion.url}
          onElementClick={() => {}}
          commentModeEnabled={false}
          comments={[]}
        />
      </div>
    );
  }

  return (
    <div className="theme-dark h-screen flex flex-col">
      <TopBar
        projectName={project.name}
        versions={project.versions}
        currentVersionId={currentVersion.id}
        onVersionChange={handleVersionChange}
        viewportWidth={viewportSize.width}
        commentCount={comments.length}
        isPanelOpen={isPanelOpen}
        onTogglePanel={() => setIsPanelOpen(!isPanelOpen)}
        userType={session.userType}
        toolbarHiddenForClients={!project.showClientToolbar}
        onLogout={handleLogout}
      />

      {actionError && (
        <div className="px-4 sm:px-6 py-2 border-b border-rule flex items-center gap-3" role="alert">
          <p className="msg msg-error flex-1 !py-2">{actionError}</p>
          <button type="button" className="btn btn-sm" onClick={() => setActionError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Prototype Frame */}
        <PrototypeFrame
          url={currentVersion.url}
          onElementClick={handleElementClick}
          commentModeEnabled={isPanelOpen}
          comments={comments}
          onDotClick={handleDotClick}
          highlightedCommentId={highlightedCommentId}
        />

        {/* Comment Panel */}
        <CommentPanel
          isOpen={isPanelOpen}
          comments={comments}
          currentUser={{ name: session.userName, type: session.userType }}
          onClose={() => setIsPanelOpen(false)}
          onDeleteComment={(comment) => setDeleteComment(comment)}
          onExport={session.userType === 'admin' ? handleExport : undefined}
          isLoading={isLoading}
          highlightedCommentId={highlightedCommentId}
          onCommentHover={setHighlightedCommentId}
        />
      </div>

      {/* Add Comment Modal */}
      <AddCommentModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setClickData(null);
        }}
        onSubmit={handleAddComment}
        elementSelector={clickData?.selector || ''}
        elementText={clickData?.elementText || ''}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={!!deleteComment}
        comment={deleteComment}
        onClose={() => setDeleteComment(null)}
        onConfirm={() => deleteComment && handleDeleteComment(deleteComment.id)}
      />
    </div>
  );
}
