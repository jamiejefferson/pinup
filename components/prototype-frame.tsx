'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Comment, ElementClickData } from '@/types';
import { getIframeScript } from '@/lib/selectors';

interface PrototypeFrameProps {
  url: string;
  onElementClick: (data: ElementClickData) => void;
  commentModeEnabled: boolean;
  comments: Comment[];
  onDotClick?: (commentId: string) => void;
  highlightedCommentId?: string | null;
}

/**
 * Iframe wrapper for displaying prototypes with click capture
 * Comment dots are rendered inside the iframe for smooth scrolling
 */
export function PrototypeFrame({
  url,
  onElementClick,
  commentModeEnabled,
  comments,
  onDotClick,
  highlightedCommentId,
}: PrototypeFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Incremented every time the injected script reports ready. The prototype
  // re-runs the script after each in-prototype navigation, so state must be
  // re-sent on every ready, not just the first.
  const [readyCount, setReadyCount] = useState(0);
  const iframeReady = readyCount > 0;

  // Inject click handler script into iframe
  const injectScript = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;

    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.body) return;

      // Create and inject the script
      const script = doc.createElement('script');
      script.textContent = getIframeScript();
      doc.body.appendChild(script);
    } catch (err) {
      console.error('Failed to inject script (likely cross-origin):', err);
      // For cross-origin iframes, we'll use a different approach
      setError('Unable to capture clicks on this prototype (cross-origin restriction)');
    }
  }, []);

  // Handle iframe load
  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setError(null);
    injectScript();
  }, [injectScript]);

  // The iframe is server-rendered, so a cached prototype can finish loading
  // before React hydrates and attaches onLoad. Catch that case on mount.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      try {
        const doc = iframe.contentDocument;
        const href = doc?.location?.href || '';
        if (doc && doc.readyState === 'complete' && doc.body && href !== 'about:blank') {
          // The script's ready message clears the loading state
          injectScript();
        }
      } catch {
        // Cross-origin: onLoad will still fire and report the error
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [injectScript]);

  // Handle iframe error
  const handleError = useCallback(() => {
    setIsLoading(false);
    setError('Failed to load prototype');
  }, []);

  // Listen for messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;

      if (event.data.type === 'PINUP_ELEMENT_CLICK') {
        onElementClick({
          selector: event.data.selector,
          elementText: event.data.elementText,
          clickX: event.data.clickX,
          clickY: event.data.clickY,
          viewportWidth: event.data.viewportWidth,
          viewportHeight: event.data.viewportHeight,
        });
      } else if (event.data.type === 'PINUP_IFRAME_READY') {
        setIsLoading(false);
        setReadyCount((n) => n + 1);
      } else if (event.data.type === 'PINUP_DOT_CLICK') {
        // Handle dot click from inside iframe
        onDotClick?.(event.data.commentId);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onElementClick, onDotClick]);

  // Send comment mode state to iframe when it changes or the script (re)loads
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow || !iframeReady) return;

    iframe.contentWindow.postMessage({
      type: 'PINUP_SET_COMMENT_MODE',
      enabled: commentModeEnabled,
    }, '*');
  }, [commentModeEnabled, readyCount, iframeReady]);

  // Send comments to iframe for dot rendering
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow || !iframeReady) return;

    // Send comment data needed for dot positioning
    const commentData = comments.map((c) => ({
      id: c.id,
      selector: c.elementSelector,
      clickX: c.clickX,
      clickY: c.clickY,
    }));

    iframe.contentWindow.postMessage({
      type: 'PINUP_UPDATE_COMMENTS',
      comments: commentData,
    }, '*');
  }, [comments, readyCount, iframeReady]);

  // Send highlight state to iframe
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow || !iframeReady) return;

    iframe.contentWindow.postMessage({
      type: 'PINUP_SET_HIGHLIGHT',
      commentId: highlightedCommentId,
    }, '*');
  }, [highlightedCommentId, readyCount, iframeReady]);

  return (
    <div className="relative flex-1 bg-ground">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-ground" role="status">
          <div className="flex items-center gap-3">
            <span className="spinner" aria-hidden="true" />
            <p className="text-[13px] font-light text-body">PinUp is loading the prototype…</p>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-ground">
          <div className="max-w-md px-4">
            <div className="msg msg-error mb-4" role="alert">
              <p className="font-semibold mb-1">The prototype did not load</p>
              <p className="font-light text-body">{error}. Try again, and if it still fails, ask the person who sent you the link.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setError(null);
                if (iframeRef.current) {
                  iframeRef.current.src = url;
                }
              }}
              className="btn"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={url}
        onLoad={handleLoad}
        onError={handleError}
        className="w-full h-full border-0 bg-white"
        title="Prototype"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
      />

      {commentModeEnabled && !isLoading && !error && (
        <div
          className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-[var(--subtle-line)] bg-ground px-4 py-2 text-[13px] text-ink"
          style={{ boxShadow: 'var(--shadow-float)' }}
        >
          <span className="dot">Click anything to add a comment</span>
        </div>
      )}
    </div>
  );
}
