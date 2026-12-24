"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ShareBookingCardProps {
  clinicSlug: string;
}

export function ShareBookingCard({ clinicSlug }: ShareBookingCardProps) {
  const [copied, setCopied] = React.useState(false);
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const publicPath = `/${clinicSlug}`;
  const fullUrl = origin ? `${origin}${publicPath}` : publicPath;

  function handleCopy() {
    void navigator.clipboard.writeText(fullUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tautan Booking Publik</CardTitle>
        <CardDescription>
          Bagikan tautan ini di bio Instagram, Google Maps, atau pesan otomatis WhatsApp agar
          pasien dapat langsung menjadwalkan kunjungan.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <code className="truncate rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
          {fullUrl}
        </code>
        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Salin Tautan</span>
              </>
            )}
          </Button>
          <Button asChild size="sm">
            <Link href={publicPath} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
              <span>Buka Halaman</span>
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
