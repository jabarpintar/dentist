"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, MessageCircle, Send, Sparkles, X } from "lucide-react";
import {
  generateRehaniAssistantReply,
  type ConciergeDoctorInfo,
  type ConciergeServiceInfo,
} from "@/lib/concierge/rehani-assistant";

interface RehaniConciergeWidgetProps {
  clinicName: string;
  clinicSlug: string;
  clinicAddress?: string;
  whatsappPhone: string;
  services: ConciergeServiceInfo[];
  doctors: ConciergeDoctorInfo[];
}

interface ChatMessage {
  id: string;
  sender: "assistant" | "user";
  text: string;
  action?: {
    label: string;
    href: string;
  };
  externalAction?: {
    label: string;
    href: string;
  };
}

const QUICK_PROMPTS = [
  "Hari Minggu buka jam berapa?",
  "Perlu bayar di muka?",
  "Harga scaling berapa?",
  "Alamat klinik di mana?",
  "Cara reschedule?",
] as const;

export function RehaniConciergeWidget({
  clinicName,
  clinicSlug,
  clinicAddress,
  whatsappPhone,
  services,
  doctors,
}: RehaniConciergeWidgetProps) {
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState("");
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: `Halo, saya asisten otomatis ${clinicName}. Tanyakan jam buka, biaya di muka, estimasi harga mulai, alamat, atau cara reschedule — jawaban intinya langsung saya sampaikan. Untuk kondisi khusus, saya arahkan ke admin WhatsApp.`,
    },
  ]);

  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  React.useEffect(() => {
    if (!open) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open]);

  function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const reply = generateRehaniAssistantReply(trimmed, {
      clinicName,
      clinicSlug,
      clinicAddress,
      clinicPhone: whatsappPhone,
      services,
      doctors,
    });

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: trimmed },
      {
        id: `a-${Date.now() + 1}`,
        sender: "assistant",
        text: reply.text,
        action: reply.suggestedAction,
        externalAction: reply.externalAction,
      },
    ]);
    setInputValue("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendPrompt(inputValue);
  }

  const normalizedPhone = whatsappPhone.replace(/[^0-9]/g, "").replace(/^0/, "62");
  const waPrefill = encodeURIComponent(
    `Halo Admin ${clinicName}, saya ingin bertanya seputar jadwal kunjungan atau layanan.`
  );
  const waUrl = `https://wa.me/${normalizedPhone}?text=${waPrefill}`;

  return (
    <div className="fixed bottom-[86px] right-4 z-40 sm:bottom-6 sm:right-6">
      {open ? (
        <div
          role="dialog"
          aria-label="Asisten Tanya Rehani"
          className="flex h-[520px] max-h-[calc(100dvh-10rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-[#DFD5C5] bg-[#FFFDF8] shadow-2xl sm:max-h-[75vh]"
        >
          <div className="flex items-start justify-between gap-3 bg-[#211A13] px-5 py-4 text-[#F3ECDD]">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9C877]/15 text-[#E9C877]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-serif text-base font-medium leading-tight text-[#FAF6EE]">
                  Tanya Rehani
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#D8CBB2]">
                  Asisten otomatis — bukan admin, bukan pengganti diagnosis dokter.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup asisten"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#D8CBB2] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9C877]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={msg.sender === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    msg.sender === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-[#211A13] px-3.5 py-2.5 text-xs leading-relaxed text-[#FAF6EE]"
                      : "max-w-[92%] space-y-2.5 rounded-2xl rounded-bl-sm border border-[#E3D7C0] bg-[#F3ECDD] px-3.5 py-2.5 text-xs leading-relaxed text-[#211A13]"
                  }
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.action || msg.externalAction ? (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.action ? (
                        <Link
                          href={msg.action.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF8] px-3 py-1.5 text-[11px] font-semibold text-[#211A13] ring-1 ring-[#D9C9A6] transition-colors hover:bg-[#211A13] hover:text-[#FAF6EE]"
                        >
                          <span>{msg.action.label}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ) : null}
                      {msg.externalAction ? (
                        <a
                          href={msg.externalAction.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF8] px-3 py-1.5 text-[11px] font-semibold text-[#8A6420] ring-1 ring-[#D9C9A6] transition-colors hover:bg-[#211A13] hover:text-[#E9C877]"
                        >
                          <span>{msg.externalAction.label}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendPrompt(prompt)}
                  className="min-h-[36px] rounded-full border border-[#E3D7C0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#5C4632] transition-colors hover:border-[#A87C2F] hover:text-[#211A13]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E3D7C0] bg-[#FAF6EE] p-3">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder="Tulis pertanyaan…"
                aria-label="Tulis pertanyaan"
                className="h-11 flex-1 rounded-full border border-[#CFC0A2] bg-white px-4 text-xs text-[#211A13] placeholder:text-[#6B5D4C] focus:border-[#8A6420] focus:outline-none focus:ring-2 focus:ring-[#A87C2F]/35"
              />
              <button
                type="submit"
                aria-label="Kirim pertanyaan"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#211A13] text-[#E9C877] transition-colors hover:bg-[#8A6420] hover:text-white"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <p className="mt-2 px-1 text-[11px] leading-snug text-[#6B5D4C]">
              Tidak memberikan diagnosis medis. Butuh admin manusia?{" "}
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1E7A4F] underline underline-offset-2 hover:text-[#175F3D]"
              >
                <MessageCircle className="h-3 w-3" aria-hidden="true" />
                <span>Chat WhatsApp</span>
              </a>
            </p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label="Buka asisten Tanya Rehani"
          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#211A13] px-5 text-xs font-semibold text-[#FAF6EE] shadow-[0_18px_45px_rgba(33,26,19,0.28)] transition-all duration-200 hover:bg-[#8A6420] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2 sm:min-h-[52px] sm:text-sm"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#35C37D]" aria-hidden="true" />
          <span>Tanya Rehani</span>
        </button>
      )}
    </div>
  );
}
