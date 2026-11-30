"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import { useRating } from "@/context/RatingsContext";
import type { Movie, Series } from "@/types";

type TopTenListProps = {
  title: string;
  subtitle?: string;
  href: string;
  items: (Movie | Series)[];
  type: "movie" | "series";
};

function TopTenRailCard({
  item,
  index,
  type,
}: {
  item: Movie | Series;
  index: number;
  type: "movie" | "series";
}) {
  const rank = index + 1;
  const isSeries = "seasons" in item;
  const { rating } = useRating(item._id, item.rating, item.reviewCount);

  return (
    <Link
      href={`/${type === "movie" ? "movies" : "series"}/${item._id}`}
      className={`topten-rail-card ${rank >= 10 ? "is-double-digit" : ""}`}
    >
      {/* Giant rank number tucked behind the left edge of the poster */}
      <span className="topten-back-num" aria-hidden="true">
        {rank}
      </span>

      <div className="topten-rail-main">
        <div className="topten-rail-poster">
          <Image
            src={item.posterUrl}
            alt={`${item.title} poster`}
            fill
            sizes="(max-width: 760px) 150px, 185px"
            style={{ objectFit: "cover" }}
          />
          <div className="topten-rail-score-pill">
            <Star size={11} fill="currentColor" aria-hidden="true" />
            <span>{rating.toFixed(1)}</span>
          </div>
          <div className="movie-card-overlay">
            <span className="movie-card-play">
              <Play size={18} fill="currentColor" aria-hidden="true" />
            </span>
          </div>
        </div>

        <div className="topten-rail-meta-box">
          <h3 className="topten-rail-title">{item.title}</h3>
          <p className="topten-rail-sub">
            <span>{item.year}</span>
            <span className="movie-card-dot" aria-hidden="true" />
            <span>{item.genre[0]}</span>
            <span className="movie-card-dot" aria-hidden="true" />
            <span>
              {isSeries
                ? `${(item as Series).seasons}S`
                : `${(item as Movie).runtime}m`}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}

export default function TopTenList({
  title,
  subtitle,
  href,
  items,
  type,
}: TopTenListProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isDown = useRef(false);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const startScrollLeft = useRef(0);
  const [dragging, setDragging] = useState(false);

  const scrollBy = (direction: 1 | -1) => {
    viewportRef.current?.scrollBy({
      left: direction * 580,
      behavior: "smooth",
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    isDown.current = true;
    isDragging.current = false;
    startX.current = e.clientX;
    startY.current = e.clientY;
    startScrollLeft.current = viewport.scrollLeft;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDown.current) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    const deltaX = e.clientX - startX.current;
    const deltaY = e.clientY - startY.current;
    if (!isDragging.current && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
      isDragging.current = true;
      setDragging(true);
    }
    if (isDragging.current) {
      viewport.scrollLeft = startScrollLeft.current - deltaX;
    }
  };

  const onPointerUp = () => {
    if (!isDown.current) return;
    isDown.current = false;
    if (isDragging.current) {
      setTimeout(() => {
        isDragging.current = false;
        setDragging(false);
      }, 60);
    } else {
      setDragging(false);
    }
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <section className={`section ${type === "series" ? "topten-violet" : ""}`}>
      <div className="container">
        <div className="section-head">
          <div>
            <h2 className="section-title">{title}</h2>
            {subtitle ? <p className="section-sub">{subtitle}</p> : null}
          </div>
          <Link href={href} className="section-link">
            See full ranking
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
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
            className="hscroll-viewport topten-rail-viewport"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClickCapture={onClickCapture}
            onDragStart={(e) => e.preventDefault()}
          >
            <div className="topten-rail-track">
              {items.map((item, index) => (
                <TopTenRailCard
                  key={item._id}
                  item={item}
                  index={index}
                  type={type}
                />
              ))}
            </div>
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
