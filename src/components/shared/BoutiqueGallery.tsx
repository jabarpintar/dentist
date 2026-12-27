"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

export interface BoutiqueGalleryItem {
  src: string;
  alt: string;
  eyebrow: string;
  title: string;
  description: string;
}

interface BoutiqueGalleryProps {
  items: readonly BoutiqueGalleryItem[];
}

export function BoutiqueGallery({ items }: BoutiqueGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const triggerRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const lastOpenedIndexRef = React.useRef<number | null>(null);

  const closeModal = React.useCallback(() => {
    setActiveIndex(null);
    const returnIndex = lastOpenedIndexRef.current;
    if (returnIndex !== null) {
      requestAnimationFrame(() => {
        triggerRefs.current[returnIndex]?.focus();
      });
    }
  }, []);

  React.useEffect(() => {
    if (activeIndex === null) return;

    lastOpenedIndexRef.current = activeIndex;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeModal();
      } else if (event.key === "ArrowRight") {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      } else if (event.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, items.length, closeModal]);

  const activeItem = activeIndex !== null ? items[activeIndex] : undefined;

  return (
    <>
      <div className="grid gap-6 md:grid-cols-3">
        {items.map((item, index) => (
          <article key={item.title} className="group space-y-3.5">
            <button
              ref={(el) => {
                triggerRefs.current[index] = el;
              }}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Perbesar foto ${item.title}`}
              className="relative block aspect-[4/5] w-full overflow-hidden rounded-t-[130px] rounded-b-[20px] border border-[#E3D7C0] bg-[#EDE6DA] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F]"
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 768px) 100vw, 360px"
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <span className="pointer-events-none absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1B19]/65 text-[#FAF7F2] opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100">
                <Expand className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
            <div className="space-y-1 px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
                {item.eyebrow}
              </p>
              <h3 className="font-serif text-xl font-medium text-[#1C1B19]">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[#5A554E]">{item.description}</p>
            </div>
          </article>
        ))}
      </div>

      {activeItem && activeIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1B19]/88 p-4 backdrop-blur-md"
          onClick={closeModal}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#1C1B19] text-[#FAF7F2] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeModal}
              aria-label="Tutup galeri"
              className="absolute right-3.5 top-3.5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#1C1B19]/75 text-[#FAF7F2] backdrop-blur-xs transition-colors hover:bg-[#1C1B19] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC180]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="relative h-[60vh] max-h-[540px] w-full bg-black/40">
              <Image
                src={activeItem.src}
                alt={activeItem.alt}
                fill
                sizes="(max-width: 768px) 95vw, 672px"
                className="object-contain"
              />
              {items.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Foto sebelumnya"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + items.length) % items.length)
                    }
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#1C1B19]/70 text-[#FAF7F2] backdrop-blur-xs hover:bg-[#1C1B19] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC180]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto berikutnya"
                    onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#1C1B19]/70 text-[#FAF7F2] backdrop-blur-xs hover:bg-[#1C1B19] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC180]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>

            <div className="space-y-1 p-5 sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFC180]">
                {activeItem.eyebrow} · {activeIndex + 1}/{items.length}
              </p>
              <h4 className="font-serif text-xl font-medium text-[#FAF7F2]">{activeItem.title}</h4>
              <p className="text-sm text-[#CFC8BC]">{activeItem.description}</p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
