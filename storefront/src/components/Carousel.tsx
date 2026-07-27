import { useRef, useState } from 'react';

interface CarouselProps {
  images: string[];
  alt: string;
  className?: string;
  showArrows?: boolean;
  showDots?: boolean;
}

const SWIPE_THRESHOLD = 40;

export function Carousel({ images, alt, className = '', showArrows = true, showDots = true }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef(0);

  if (images.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-sm text-slate-400 ${className}`}>
        Нет фото
      </div>
    );
  }

  function go(to: number, e?: { preventDefault(): void; stopPropagation(): void }) {
    e?.preventDefault();
    e?.stopPropagation();
    setIndex((to + images.length) % images.length);
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const delta = touchDeltaX.current;
    if (Math.abs(delta) > SWIPE_THRESHOLD) {
      e.preventDefault();
      go(delta > 0 ? index - 1 : index + 1);
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
  }

  return (
    <div
      className={`group/carousel relative overflow-hidden ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex h-full transition-transform duration-300 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {images.map((src, i) => (
          <img
            key={src + i}
            src={src}
            alt={`${alt} ${i + 1}`}
            draggable={false}
            className="h-full w-full shrink-0 object-cover"
          />
        ))}
      </div>

      {showArrows && images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => go(index - 1, e)}
            aria-label="Предыдущее фото"
            className="absolute left-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-sm text-slate-700 opacity-0 shadow transition-opacity group-hover/carousel:opacity-100 hover:bg-white"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => go(index + 1, e)}
            aria-label="Следующее фото"
            className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-sm text-slate-700 opacity-0 shadow transition-opacity group-hover/carousel:opacity-100 hover:bg-white"
          >
            ›
          </button>
        </>
      )}

      {showDots && images.length > 1 && (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => go(i, e)}
              aria-label={`Фото ${i + 1}`}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                i === index ? 'bg-white' : 'bg-white/50'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
