"use client";

import {
  FDI_LOWER_LEFT,
  FDI_LOWER_RIGHT,
  FDI_UPPER_LEFT,
  FDI_UPPER_RIGHT,
} from "@/features/emr/schemas/emr-schemas";
import { cn } from "@/lib/utils/cn";

interface OdontogramPickerProps {
  selectedTeeth: string[];
  onChange: (nextTeeth: string[]) => void;
  disabled?: boolean;
}

export function OdontogramPicker({
  selectedTeeth,
  onChange,
  disabled = false,
}: OdontogramPickerProps) {
  const selectedSet = new Set(selectedTeeth);

  function toggleTooth(code: string) {
    if (disabled) {
      return;
    }
    if (selectedSet.has(code)) {
      onChange(selectedTeeth.filter((item) => item !== code));
    } else {
      onChange([...selectedTeeth, code]);
    }
  }

  function renderRow(leftCodes: readonly string[], rightCodes: readonly string[], label: string) {
    return (
      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-center gap-1">
          <div className="flex flex-wrap gap-1">
            {leftCodes.map((code) => {
              const active = selectedSet.has(code);
              return (
                <button
                  key={code}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleTooth(code)}
                  className={cn(
                    "h-8 w-8 rounded border font-mono text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background text-foreground hover:bg-accent"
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
              const active = selectedSet.has(code);
              return (
                <button
                  key={code}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleTooth(code)}
                  className={cn(
                    "h-8 w-8 rounded border font-mono text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background text-foreground hover:bg-accent"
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
    <div className="space-y-3 rounded-md border border-border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground">
          Odontogram FDI (klik nomor gigi yang diperiksa/ditangani)
        </span>
        {selectedTeeth.length > 0 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([])}
            className="text-xs text-muted-foreground underline hover:text-foreground"
          >
            Bersihkan ({selectedTeeth.length} gigi)
          </button>
        ) : null}
      </div>

      {renderRow(FDI_UPPER_RIGHT, FDI_UPPER_LEFT, "Rahang Atas (Kanan 18–11 | Kiri 21–28)")}
      {renderRow(FDI_LOWER_RIGHT, FDI_LOWER_LEFT, "Rahang Bawah (Kanan 48–41 | Kiri 31–38)")}
    </div>
  );
}
