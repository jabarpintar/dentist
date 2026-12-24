"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createCrmFollowupAction,
  updateCrmFollowupStatusAction,
  updatePatientCrmAction,
} from "@/features/crm/actions/crm-actions";
import type {
  ClinicCrmData,
  CrmPatientItem,
  PatientSegment,
} from "@/features/crm/queries/crm-queries";
import {
  CRM_FOLLOWUP_STATUSES,
  CRM_FOLLOWUP_STATUS_LABELS,
  PRESET_CRM_TAGS,
  PRESET_RECALL_REASONS,
  type CrmFollowupStatus,
} from "@/features/crm/schemas/crm-schemas";
import { buildWhatsAppRecallUrl } from "@/lib/utils/whatsapp";
import { cn } from "@/lib/utils/cn";

interface CrmWorkspaceProps {
  data: ClinicCrmData;
  clinicName: string;
  clinicSlug: string;
  todayIso: string;
  canManage: boolean;
}

const SEGMENT_LABELS: Record<PatientSegment, string> = {
  new: "Pasien Baru",
  regular: "Pasien Rutin",
  needs_recall: "Perlu Kontrol (>6 Bln)",
  no_show_risk: "Riwayat Batal / No-Show",
};

export function CrmWorkspace({
  data,
  clinicName,
  clinicSlug,
  todayIso,
  canManage,
}: CrmWorkspaceProps) {
  const router = useRouter();
  const [selectedSegment, setSelectedSegment] = React.useState<PatientSegment | "all">("all");
  const [origin, setOrigin] = React.useState("");
  const [patientId, setPatientId] = React.useState(data.patients[0]?.id ?? "");
  const [reason, setReason] = React.useState<string>(PRESET_RECALL_REASONS[0]);
  const [dueDate, setDueDate] = React.useState(todayIso);
  const [notes, setNotes] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const bookingUrl = origin ? `${origin}/${clinicSlug}/book` : `/${clinicSlug}/book`;

  const filteredPatients = React.useMemo(() => {
    if (selectedSegment === "all") {
      return data.patients;
    }
    return data.patients.filter((patient) => patient.segment === selectedSegment);
  }, [data.patients, selectedSegment]);

  function handleCreateFollowup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!patientId) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await createCrmFollowupAction({
        patient_id: patientId,
        reason,
        due_date: dueDate,
        notes,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setNotes("");
      setStatusMessage("Jadwal pengingat kontrol berhasil ditambahkan ke antrean CRM.");
      router.refresh();
    });
  }

  function handleStatusUpdate(id: string, status: CrmFollowupStatus) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await updateCrmFollowupStatusAction({ id, status });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage(`Status follow-up diperbarui: ${CRM_FOLLOWUP_STATUS_LABELS[status]}.`);
      router.refresh();
    });
  }

  function handleToggleTag(patient: CrmPatientItem, tag: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    const hasTag = patient.crm_tags.includes(tag);
    const nextTags = hasTag
      ? patient.crm_tags.filter((item) => item !== tag)
      : [...patient.crm_tags, tag];

    startTransition(async () => {
      const result = await updatePatientCrmAction({
        patient_id: patient.id,
        crm_tags: nextTags,
        crm_notes: patient.crm_notes ?? "",
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(SEGMENT_LABELS) as PatientSegment[]).map((segment) => (
          <button
            key={segment}
            type="button"
            onClick={() =>
              setSelectedSegment((prev) => (prev === segment ? "all" : segment))
            }
            className={cn(
              "rounded-lg border p-4 text-left transition-colors",
              selectedSegment === segment
                ? "border-primary bg-primary/5"
                : "border-border bg-background hover:bg-muted/30"
            )}
          >
            <p className="text-xs font-medium text-muted-foreground">{SEGMENT_LABELS[segment]}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data.segmentCounts[segment]}
            </p>
          </button>
        ))}
      </div>

      {canManage && data.patients.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Jadwalkan Pengingat Kontrol (Recall)</CardTitle>
            <CardDescription>
              Catat pasien yang perlu dihubungi kembali untuk scaling 6 bulanan, kontrol behel, atau
              follow-up pasca perawatan.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateFollowup}>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <label htmlFor="crm-patient" className="text-sm font-medium">
                  Pasien
                </label>
                <select
                  id="crm-patient"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={patientId}
                  onChange={(event) => setPatientId(event.target.value)}
                >
                  {data.patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.full_name} ({patient.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="crm-reason" className="text-sm font-medium">
                  Tujuan Kontrol / Follow-up
                </label>
                <Input
                  id="crm-reason"
                  list="recall-reason-presets"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  required
                />
                <datalist id="recall-reason-presets">
                  {PRESET_RECALL_REASONS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-2">
                <label htmlFor="crm-due" className="text-sm font-medium">
                  Tanggal Pengingat
                </label>
                <Input
                  id="crm-due"
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2 sm:col-span-3">
                <label htmlFor="crm-notes" className="text-sm font-medium">
                  Catatan (opsional)
                </label>
                <Input
                  id="crm-notes"
                  placeholder="Contoh: Pasien lebih nyaman jadwal Sabtu pagi."
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter className="justify-end">
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending ? "Menyimpan..." : "Tambah ke Antrean Follow-up"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Antrean Follow-up &amp; Recall ({data.followups.length})
          </CardTitle>
          <CardDescription>
            Kirim pengingat WhatsApp dalam 1 klik lengkap dengan tautan booking langsung klinik Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.followups.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada antrean follow-up. Tambahkan jadwal kontrol pasien di form di atas.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {data.followups.map((item) => {
                const waUrl = buildWhatsAppRecallUrl({
                  patientPhone: item.patient_phone,
                  patientName: item.patient_name,
                  clinicName,
                  reason: item.reason,
                  bookingUrl,
                });

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{item.patient_name}</span>
                        <Badge variant="outline">{item.due_date}</Badge>
                        <Badge variant="secondary">{CRM_FOLLOWUP_STATUS_LABELS[item.status]}</Badge>
                      </div>
                      <p className="text-xs text-foreground">{item.reason}</p>
                      {item.notes ? (
                        <p className="text-xs text-muted-foreground">{item.notes}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {waUrl ? (
                        <Button asChild variant="outline" size="sm">
                          <a href={waUrl} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Kirim WA</span>
                          </a>
                        </Button>
                      ) : null}

                      {canManage ? (
                        <select
                          aria-label={`Status follow-up ${item.patient_name}`}
                          className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                          value={item.status}
                          disabled={isPending}
                          onChange={(event) =>
                            handleStatusUpdate(item.id, event.target.value as CrmFollowupStatus)
                          }
                        >
                          {CRM_FOLLOWUP_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {CRM_FOLLOWUP_STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Segmentasi &amp; Tag Pasien ({filteredPatients.length})
            </CardTitle>
            <CardDescription>
              {selectedSegment === "all"
                ? "Menampilkan seluruh pasien klinik. Klik kartu segmen di atas untuk memfilter."
                : `Menampilkan segmen: ${SEGMENT_LABELS[selectedSegment]}.`}
            </CardDescription>
          </div>
          {selectedSegment !== "all" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelectedSegment("all")}
            >
              Tampilkan Semua
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {filteredPatients.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tidak ada pasien pada segmen ini.</p>
          ) : (
            <div className="divide-y divide-border">
              {filteredPatients.map((patient) => {
                const waUrl = buildWhatsAppRecallUrl({
                  patientPhone: patient.phone,
                  patientName: patient.full_name,
                  clinicName,
                  reason: "Kontrol & Pemeriksaan Gigi Berkala",
                  bookingUrl,
                });

                return (
                  <div
                    key={patient.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                  >
                    <div className="space-y-2 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{patient.full_name}</span>
                        <Badge variant="secondary">{SEGMENT_LABELS[patient.segment]}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {patient.phone} · {patient.total_appointments} kunjungan
                        </span>
                      </div>

                      {canManage ? (
                        <div className="flex flex-wrap gap-1.5">
                          {PRESET_CRM_TAGS.map((tag) => {
                            const active = patient.crm_tags.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                disabled={isPending}
                                onClick={() => handleToggleTag(patient, tag)}
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
                                  active
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                                )}
                              >
                                {active ? `✓ ${tag}` : `+ ${tag}`}
                              </button>
                            );
                          })}
                        </div>
                      ) : patient.crm_tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {patient.crm_tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {waUrl ? (
                      <Button asChild variant="outline" size="sm" className="shrink-0">
                        <a href={waUrl} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Sapa via WA</span>
                        </a>
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
