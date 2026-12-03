import React, { useEffect, useRef, useState } from 'react';

interface InteractiveMarqueeStripProps {
  children: React.ReactNode;
  /** Gap and alignment classes for each track copy (must include matching trailing pr-* equal to gap-*) */
  trackClassName?: string;
  /** Viewport wrapper classes */
  className?: string;
  /** Auto-scroll speed in pixels per second */
  speedPxPerSec?: number;
}

/**
 * Continuous right-to-left marquee that pauses on hover/touch/drag/wheel
 * and supports smooth manual horizontal dragging, trackpad swiping, and touch scrolling.
 */
export const InteractiveMarqueeStrip: React.FC<InteractiveMarqueeStripProps> = ({
  children,
  trackClassName = 'flex items-center gap-4 pr-4 shrink-0',
  className = '',
  speedPxPerSec = 36,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackARef = useRef<HTMLDivElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isTouchPausedRef = useRef(false);
  const isWheelPausedRef = useRef(false);

  const floatScrollRef = useRef(0);
  const dragStartXRef = useRef(0);
  const dragStartScrollRef = useRef(0);
  const dragDistanceRef = useRef(0);

  const touchResumeTimerRef = useRef<number | null>(null);
  const wheelResumeTimerRef = useRef<number | null>(null);

  // Sync manual scroll wrapping cleanly in both directions
  const normalizeScroll = (el: HTMLDivElement) => {
    const halfWidth = trackARef.current?.offsetWidth || 0;
    if (halfWidth <= 0) return;
    if (el.scrollLeft >= halfWidth) {
      el.scrollLeft -= halfWidth;
      floatScrollRef.current = el.scrollLeft;
    } else if (el.scrollLeft < 0) {
      el.scrollLeft += halfWidth;
      floatScrollRef.current = el.scrollLeft;
    }
  };

  // Smooth rAF auto-scroll when not paused
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const el = viewportRef.current;
      const halfWidth = trackARef.current?.offsetWidth || 0;

      if (
        el &&
        halfWidth > 0 &&
        !isHoveredRef.current &&
        !isDraggingRef.current &&
        !isTouchPausedRef.current &&
        !isWheelPausedRef.current
      ) {
        // Keep float tracker synced if user scrolled natively while paused earlier
        if (Math.abs(floatScrollRef.current - el.scrollLeft) > 2) {
          floatScrollRef.current = el.scrollLeft;
        }
        floatScrollRef.current += speedPxPerSec * dt;
        if (floatScrollRef.current >= halfWidth) {
          floatScrollRef.current -= halfWidth;
        }
        el.scrollLeft = floatScrollRef.current;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [speedPxPerSec]);

  // Global mouse move / up listeners for smooth drag even outside element bounds
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const el = viewportRef.current;
      const halfWidth = trackARef.current?.offsetWidth || 0;
      if (!el) return;

      const dx = e.clientX - dragStartXRef.current;
      dragDistanceRef.current = Math.max(dragDistanceRef.current, Math.abs(dx));

      let nextLeft = dragStartScrollRef.current - dx;
      if (halfWidth > 0) {
        while (nextLeft < 0) nextLeft += halfWidth;
        while (nextLeft >= halfWidth) nextLeft -= halfWidth;
      }
      el.scrollLeft = nextLeft;
      floatScrollRef.current = nextLeft;
    };

    const handleWindowMouseUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, []);

  // Trackpad horizontal swipe or Shift+Wheel manual scrolling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      const hasHorizontalDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!hasHorizontalDelta && !e.shiftKey) return;

      e.preventDefault();
      const delta = hasHorizontalDelta ? e.deltaX : e.deltaY;
      const halfWidth = trackARef.current?.offsetWidth || 0;
      let nextLeft = el.scrollLeft + delta;
      if (halfWidth > 0) {
        while (nextLeft < 0) nextLeft += halfWidth;
        while (nextLeft >= halfWidth) nextLeft -= halfWidth;
      }
      el.scrollLeft = nextLeft;
      floatScrollRef.current = nextLeft;

      isWheelPausedRef.current = true;
      if (wheelResumeTimerRef.current) {
        window.clearTimeout(wheelResumeTimerRef.current);
      }
      wheelResumeTimerRef.current = window.setTimeout(() => {
        isWheelPausedRef.current = false;
      }, 1200);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      if (wheelResumeTimerRef.current) {
        window.clearTimeout(wheelResumeTimerRef.current);
      }
      if (touchResumeTimerRef.current) {
        window.clearTimeout(touchResumeTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={viewportRef}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        const el = viewportRef.current;
        if (!el) return;
        isDraggingRef.current = true;
        setIsDragging(true);
        dragStartXRef.current = e.clientX;
        dragStartScrollRef.current = el.scrollLeft;
        dragDistanceRef.current = 0;
      }}
      onTouchStart={() => {
        isTouchPausedRef.current = true;
        if (touchResumeTimerRef.current) {
          window.clearTimeout(touchResumeTimerRef.current);
        }
      }}
      onTouchEnd={() => {
        if (touchResumeTimerRef.current) {
          window.clearTimeout(touchResumeTimerRef.current);
        }
        touchResumeTimerRef.current = window.setTimeout(() => {
          isTouchPausedRef.current = false;
        }, 1600);
      }}
      onScroll={() => {
        const el = viewportRef.current;
        if (!el) return;
        normalizeScroll(el);
        floatScrollRef.current = el.scrollLeft;
      }}
      onClickCapture={(e) => {
        if (dragDistanceRef.current > 6) {
          e.stopPropagation();
          e.preventDefault();
          dragDistanceRef.current = 0;
        }
      }}
      className={`relative w-full overflow-x-auto no-scrollbar select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      <div className="flex w-max items-start">
        <div ref={trackARef} className={trackClassName}>
          {children}
        </div>
        <div className={trackClassName} aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
};
