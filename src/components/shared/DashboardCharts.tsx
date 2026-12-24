import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface DailyChartPoint {
  label: string;
  value: number;
}

export interface BreakdownItem {
  label: string;
  value: number;
}

interface DailyBarChartProps {
  title: string;
  description?: string;
  points: DailyChartPoint[];
}

export function DailyBarChart({ title, description, points }: DailyBarChartProps) {
  const maxValue = Math.max(1, ...points.map((point) => point.value));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <div className="flex h-40 items-end gap-2 pt-4">
          {points.map((point) => {
            const heightPercent = Math.round((point.value / maxValue) * 100);
            return (
              <div key={point.label} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="font-mono text-[11px] font-medium text-foreground">
                  {point.value}
                </span>
                <div className="flex h-24 w-full items-end rounded-t bg-muted/40 p-0.5">
                  <div
                    className="w-full rounded-t bg-primary transition-all"
                    style={{ height: `${point.value > 0 ? Math.max(10, heightPercent) : 0}%` }}
                  />
                </div>
                <span className="truncate text-[11px] text-muted-foreground">{point.label}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

interface HorizontalBreakdownChartProps {
  title: string;
  description?: string;
  items: BreakdownItem[];
  emptyText?: string;
}

export function HorizontalBreakdownChart({
  title,
  description,
  items,
  emptyText = "Belum ada data untuk ditampilkan.",
}: HorizontalBreakdownChartProps) {
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-foreground">{item.label}</span>
                    <span className="font-mono text-muted-foreground">
                      {item.value} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${item.value > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
