"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

interface MobileNavMenuProps {
  bookingHref: string;
}

const NAV_LINKS = [
  { href: "#suasana", label: "Suasana" },
  { href: "#layanan", label: "Layanan" },
  { href: "#dokter", label: "Dokter" },
  { href: "#ulasan", label: "Ulasan" },
  { href: "#faq", label: "FAQ & Lokasi" },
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
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E3D7C0] bg-white/90 text-[#211A13] transition-colors hover:bg-[#F3ECDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F]"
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
            className="fixed inset-x-0 bottom-0 top-[69px] z-30 bg-[#211A13]/35 backdrop-blur-xs"
          />
          <nav
            id="mobile-nav-panel"
            aria-label="Navigasi mobile"
            className="fixed inset-x-4 top-[78px] z-40 rounded-3xl border border-[#E3D7C0] bg-[#FAF6EE] p-4 shadow-xl"
          >
            <div className="flex flex-col divide-y divide-[#E3D7C0]">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="py-3 text-sm font-semibold text-[#211A13] transition-colors hover:text-[#8A6420]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#E3D7C0] pt-3">
              <Link
                href="/portal"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-full border border-[#C9B896] bg-white text-xs font-semibold text-[#211A13]"
              >
                Jadwal Saya
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-full border border-[#C9B896] bg-white text-xs font-semibold text-[#5C4632]"
              >
                Masuk Staf
              </Link>
            </div>

            <a
              href={bookingHref}
              onClick={() => setOpen(false)}
              className="mt-2.5 flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-full bg-[#211A13] text-xs font-bold text-[#FAF6EE]"
            >
              <span>Booking Online</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#E9C877]" aria-hidden="true" />
            </a>
          </nav>
        </>
      ) : null}
    </div>
  );
}
