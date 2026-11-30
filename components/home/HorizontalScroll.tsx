"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

type HorizontalScrollProps = {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
};

export default function HorizontalScroll({
  title,
  subtitle,
  href,
  linkLabel = "View all",
  children,
}: HorizontalScrollProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isDown = useRef(false);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const startScrollLeft = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const scrollBy = (direction: 1 | -1) => {
    viewportRef.current?.scrollBy({
      left: direction * 520,
      behavior: "smooth",
    });
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // Only handle mouse left-click for drag scrolling; touch is handled natively by browser
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    isDown.current = true;
    isDragging.current = false;
    startX.current = event.clientX;
    startY.current = event.clientY;
    startScrollLeft.current = viewport.scrollLeft;
    pointerIdRef.current = event.pointerId;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDown.current) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const deltaX = event.clientX - startX.current;
    const deltaY = event.clientY - startY.current;

    // Only initiate drag if horizontal movement exceeds 8px and exceeds vertical movement
    if (!isDragging.current) {
      if (Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
        isDragging.current = true;
        setDragging(true);
        try {
          viewport.setPointerCapture(event.pointerId);
        } catch {
          // ignore
        }
      }
    }

    if (isDragging.current) {
      viewport.scrollLeft = startScrollLeft.current - deltaX;
    }
  };

  const onPointerUp = () => {
    if (!isDown.current) return;
    isDown.current = false;

    const viewport = viewportRef.current;
    if (viewport && pointerIdRef.current !== null) {
      try {
        if (viewport.hasPointerCapture(pointerIdRef.current)) {
          viewport.releasePointerCapture(pointerIdRef.current);
        }
      } catch {
        // ignore
      }
      pointerIdRef.current = null;
    }

    if (isDragging.current) {
      // Delay resetting isDragging slightly so that onClickCapture can cancel the click
      setTimeout(() => {
        isDragging.current = false;
        setDragging(false);
      }, 60);
    } else {
      setDragging(false);
    }
  };

  const onPointerCancel = onPointerUp;

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    // If the user actually dragged, prevent child link navigation
    if (isDragging.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <h2 className="section-title">{title}</h2>
            {subtitle ? <p className="section-sub">{subtitle}</p> : null}
          </div>
          {href ? (
            <Link href={href} className="section-link">
              {linkLabel}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className={`hscroll ${dragging ? "is-dragging" : ""}`}>
          <button
            type="button"
            className="hscroll-arrow left"
            aria-label={`Scroll ${title} left`}
            onClick={() => scrollBy(-1)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>

          <div
            ref={viewportRef}
            className="hscroll-viewport"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onClickCapture={onClickCapture}
            onDragStart={(event) => event.preventDefault()}
          >
            <div className="hscroll-track">{children}</div>
          </div>

          <button
            type="button"
            className="hscroll-arrow right"
            aria-label={`Scroll ${title} right`}
            onClick={() => scrollBy(1)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
