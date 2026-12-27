"use client";

import * as React from "react";
import { MapPin, Navigation } from "lucide-react";

interface LocationMapPreviewProps {
  clinicName: string;
  address: string;
  mapsShortUrl: string;
  embedQuery: string;
}

export function LocationMapPreview({
  clinicName,
  address,
  mapsShortUrl,
  embedQuery,
}: LocationMapPreviewProps) {
  const [showMap, setShowMap] = React.useState(false);

  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(embedQuery)}&output=embed`;

  return (
    <div className="overflow-hidden rounded-3xl border border-[#DFD5C5] bg-[#FAF7F2]">
      {showMap ? (
        <div className="relative h-56 w-full bg-[#EDE6DA]">
          <iframe
            title={`Peta lokasi ${clinicName}`}
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        </div>
      ) : (
        <div className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#1C1B19] text-[#DFC180]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="font-serif text-base font-medium text-[#1C1B19]">{clinicName}</p>
              <p className="text-xs leading-relaxed text-[#5A554E]">{address}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMap(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1C1B19] px-4 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
              <span>Tampilkan Peta Interaktif</span>
            </button>
            <a
              href={mapsShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D4C7B4] bg-white px-4 text-xs font-semibold text-[#1C1B19] transition-colors hover:border-[#1C1B19] hover:bg-[#1C1B19] hover:text-[#FAF7F2]"
            >
              <Navigation className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
              <span>Buka Google Maps</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
