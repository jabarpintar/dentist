"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

interface MobileNavMenuProps {
  bookingHref: string;
}

const NAV_LINKS = [
  { href: "#suasana", label: "Suasana Klinik" },
  { href: "#perawatan", label: "Perawatan & Biaya" },
  { href: "#dokter", label: "Tim Dokter" },
  { href: "#ulasan", label: "Ulasan & Lokasi" },
] as const;

export function MobileNavMenu({ bookingHref }: MobileNavMenuProps) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E7DFD3] bg-white/80 text-[#1C1B19] transition-colors hover:bg-[#EFE7DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59D4E]"
      >
        {open ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-[65px] z-30 bg-[#1C1B19]/35 backdrop-blur-xs"
          />
          <nav
            id="mobile-nav-panel"
            aria-label="Navigasi mobile"
            className="fixed inset-x-4 top-[74px] z-40 rounded-3xl border border-[#DFD5C5] bg-[#FAF7F2] p-4 shadow-xl"
          >
            <div className="flex flex-col divide-y divide-[#E7DFD3]">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="py-3 text-sm font-medium text-[#1C1B19] transition-colors hover:text-[#9B7532]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#E7DFD3] pt-3">
              <Link
                href="/portal"
                onClick={() => setOpen(false)}
                className="flex h-10 items-center justify-center rounded-full border border-[#D4C7B4] bg-white text-xs font-medium text-[#1C1B19]"
              >
                Jadwal Saya
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex h-10 items-center justify-center rounded-full border border-[#D4C7B4] bg-white text-xs font-medium text-[#5A554E]"
              >
                Masuk Staf
              </Link>
            </div>

            <Link
              href={bookingHref}
              onClick={() => setOpen(false)}
              className="mt-2.5 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1C1B19] text-xs font-semibold text-[#FAF7F2]"
            >
              <span>Buat Janji Temu</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            </Link>
          </nav>
        </>
      ) : null}
    </div>
  );
}
