"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { saveOdontogramMapAction } from "@/features/emr/actions/emr-actions";
import {
  FDI_LOWER_LEFT,
  FDI_LOWER_RIGHT,
  FDI_UPPER_LEFT,
  FDI_UPPER_RIGHT,
  TOOTH_CONDITIONS,
  TOOTH_CONDITION_LABELS,
  type ToothCondition,
} from "@/features/emr/schemas/emr-schemas";
import { cn } from "@/lib/utils/cn";

interface VisualOdontogramBoardProps {
  patientId: string;
  initialMap: Record<string, ToothCondition>;
}

const CONDITION_STYLES: Record<ToothCondition, string> = {
  healthy: "border-input bg-background text-foreground hover:bg-accent",
  caries: "border-red-600 bg-red-100 text-red-900",
  filling: "border-blue-600 bg-blue-100 text-blue-900",
  root_canal: "border-amber-600 bg-amber-100 text-amber-900",
  crown: "border-purple-600 bg-purple-100 text-purple-900",
  missing: "border-slate-500 bg-slate-200 text-slate-700 line-through",
};

const LEGEND_DOTS: Record<ToothCondition, string> = {
  healthy: "bg-background border border-input",
  caries: "bg-red-500",
  filling: "bg-blue-500",
  root_canal: "bg-amber-500",
  crown: "bg-purple-500",
  missing: "bg-slate-500",
};

export function VisualOdontogramBoard({ patientId, initialMap }: VisualOdontogramBoardProps) {
  const router = useRouter();
  const [toothMap, setToothMap] = React.useState<Record<string, ToothCondition>>(initialMap);
  const [activeBrush, setActiveBrush] = React.useState<ToothCondition>("caries");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function applyCondition(code: string) {
    setToothMap((prev) => {
      const next = { ...prev };
      if (activeBrush === "healthy" || prev[code] === activeBrush) {
        delete next[code];
      } else {
        next[code] = activeBrush;
      }
      return next;
    });
  }

  function handleSave() {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await saveOdontogramMapAction({
        patient_id: patientId,
        odontogram_map: toothMap,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage("Peta kondisi gigi (odontogram) berhasil disimpan.");
      router.refresh();
    });
  }

  function renderArch(leftCodes: readonly string[], rightCodes: readonly string[], label: string) {
    return (
      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-center gap-1">
          <div className="flex flex-wrap gap-1">
            {leftCodes.map((code) => {
              const cond: ToothCondition = toothMap[code] ?? "healthy";
              return (
                <button
                  key={code}
                  type="button"
                  disabled={isPending}
                  title={`Gigi ${code}: ${TOOTH_CONDITION_LABELS[cond]}`}
                  onClick={() => applyCondition(code)}
                  className={cn(
                    "h-9 w-9 rounded border font-mono text-xs font-semibold transition-colors",
                    CONDITION_STYLES[cond]
                  )}
                >
                  {code}
                </button>
              );
            })}
          </div>
          <span className="mx-1 text-xs text-muted-foreground">|</span>
          <div className="flex flex-wrap gap-1">
            {rightCodes.map((code) => {
              const cond: ToothCondition = toothMap[code] ?? "healthy";
              return (
                <button
                  key={code}
                  type="button"
                  disabled={isPending}
                  title={`Gigi ${code}: ${TOOTH_CONDITION_LABELS[cond]}`}
                  onClick={() => applyCondition(code)}
                  className={cn(
                    "h-9 w-9 rounded border font-mono text-xs font-semibold transition-colors",
                    CONDITION_STYLES[cond]
                  )}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle>Peta Kondisi Gigi Persisten (Odontogram Visual)</CardTitle>
        <CardDescription>
          Pilih kondisi di bawah lalu klik nomor gigi untuk menandai status permanen gigi pasien.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        {statusMessage ? (
          <Alert>
            <AlertDescription>{statusMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center gap-1.5">
          {TOOTH_CONDITIONS.map((condition) => (
            <button
              key={condition}
              type="button"
              onClick={() => setActiveBrush(condition)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                activeBrush === condition
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              <span className={cn("h-2.5 w-2.5 rounded-full", LEGEND_DOTS[condition])} />
              <span>{TOOTH_CONDITION_LABELS[condition]}</span>
            </button>
          ))}
        </div>

        <div className="space-y-3 rounded-md border border-border bg-muted/20 p-4">
          {renderArch(FDI_UPPER_RIGHT, FDI_UPPER_LEFT, "Rahang Atas (Kanan 18–11 | Kiri 21–28)")}
          {renderArch(FDI_LOWER_RIGHT, FDI_LOWER_LEFT, "Rahang Bawah (Kanan 48–41 | Kiri 31–38)")}
        </div>
      </CardContent>
      <CardFooter className="justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {Object.keys(toothMap).length} gigi memiliki catatan kondisi.
        </span>
        <Button type="button" size="sm" onClick={handleSave} disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan Peta Gigi"}
        </Button>
      </CardFooter>
    </Card>
  );
}
