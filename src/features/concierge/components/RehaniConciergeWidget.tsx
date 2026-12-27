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
  "Estimasi biaya perawatan",
  "Jam buka Senin–Minggu",
  "Daftar tim dokter",
  "Fasilitas & lokasi klinik",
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
      text: `Halo, selamat datang di ${clinicName}. Saya Rehani Concierge 24/7 — siap bantu info estimasi biaya, jadwal 5 dokter, fasilitas butik, atau booking slot real-time tanpa antre.`,
      action: {
        label: "Cek Slot Real-Time",
        href: `/${clinicSlug}/book`,
      },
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

  const lastUserMessage = [...messages].reverse().find((m) => m.sender === "user")?.text;
  const waPrefill = encodeURIComponent(
    lastUserMessage
      ? `Halo Admin ${clinicName}, saya ingin bertanya lebih lanjut mengenai: ${lastUserMessage}`
      : `Halo Admin ${clinicName}, saya ingin konsultasi & cek jadwal kunjungan dokter gigi.`
  );
  const normalizedPhone = whatsappPhone.replace(/[^0-9]/g, "").replace(/^0/, "62");
  const waUrl = `https://wa.me/${normalizedPhone}?text=${waPrefill}`;

  return (
    <div className="fixed bottom-[76px] right-3 z-40 sm:bottom-6 sm:right-6">
      {open ? (
        <div
          role="dialog"
          aria-label="Rehani Concierge 24/7"
          className="flex h-[500px] max-h-[calc(100dvh-10rem)] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-[#DFD5C5] bg-[#FAF7F2] shadow-2xl sm:max-h-[75vh]"
        >
          <div className="flex items-center justify-between gap-3 bg-[#1C1B19] px-5 py-4 text-[#FAF7F2]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DFC180]/15 text-[#DFC180]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-serif text-sm font-medium leading-tight text-[#FAF7F2]">
                  Rehani Concierge
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#CFC8BC]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  Asisten Virtual 24/7 · Siap Membantu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup asisten concierge"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#CFC8BC] transition-colors hover:bg-white/10 hover:text-white"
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
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-[#1C1B19] px-3.5 py-2.5 text-xs leading-relaxed text-[#FAF7F2]"
                      : "max-w-[90%] space-y-2.5 rounded-2xl rounded-bl-sm border border-[#E7DFD3] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#3D3A35] shadow-2xs"
                  }
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.action || msg.externalAction ? (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.action ? (
                        <Link
                          href={msg.action.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-semibold text-[#1C1B19] ring-1 ring-[#DFD5C5] transition-colors hover:bg-[#1C1B19] hover:text-[#FAF7F2]"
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
                          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#9B7532] ring-1 ring-[#DFC180] transition-colors hover:bg-[#1C1B19] hover:text-[#DFC180]"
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
                  className="rounded-full border border-[#DFD5C5] bg-white px-3 py-1.5 text-[11px] font-medium text-[#5A554E] transition-colors hover:border-[#C59D4E] hover:text-[#1C1B19]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E7DFD3] bg-white p-3">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder="Tanya biaya, dokter, atau jam buka..."
                aria-label="Ketik pertanyaan Anda"
                className="h-10 flex-1 rounded-full border border-[#E7DFD3] bg-[#FAF7F2] px-3.5 text-xs text-[#1C1B19] placeholder:text-[#8B8378] focus:border-[#C59D4E] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Kirim pertanyaan"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1C1B19] text-[#DFC180] transition-colors hover:bg-[#2F2D29]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] text-[#726B62]">
              <span>Ingin chat langsung dengan admin?</span>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1C1B19] hover:text-[#9B7532]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka Rehani Concierge 24/7"
          className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#DFC180]/45 bg-[#1C1B19] px-3.5 text-xs font-medium text-[#FAF7F2] shadow-lg transition-all duration-200 hover:bg-[#2A2824] hover:shadow-xl active:scale-[0.98] sm:h-12 sm:gap-2.5 sm:px-5 sm:text-sm"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <span>Tanya Rehani</span>
          <span className="hidden text-[11px] text-[#DFC180] sm:inline">· 24/7</span>
        </button>
      )}
    </div>
  );
}
