"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, Paperclip, Printer } from "lucide-react";
import { useForm } from "react-hook-form";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createMedicalRecordAction,
  upsertMedicalProfileAction,
} from "@/features/emr/actions/emr-actions";
import { OdontogramPicker } from "@/features/emr/components/OdontogramPicker";
import { VisualOdontogramBoard } from "@/features/emr/components/VisualOdontogramBoard";
import type { MedicalRecordListItem, PatientEmrDetail } from "@/features/emr/queries/emr-queries";
import {
  BLOOD_TYPES,
  BLOOD_TYPE_LABELS,
  upsertMedicalProfileSchema,
  type UpsertMedicalProfileInput,
} from "@/features/emr/schemas/emr-schemas";

interface PatientEmrWorkspaceProps {
  detail: PatientEmrDetail;
  clinicName: string;
  todayIso: string;
}

export function PatientEmrWorkspace({ detail, clinicName, todayIso }: PatientEmrWorkspaceProps) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const [visitDate, setVisitDate] = React.useState(todayIso);
  const [doctorId, setDoctorId] = React.useState(detail.doctors[0]?.id ?? "");
  const [selectedTeeth, setSelectedTeeth] = React.useState<string[]>([]);
  const [subjective, setSubjective] = React.useState("");
  const [objective, setObjective] = React.useState("");
  const [assessment, setAssessment] = React.useState("");
  const [plan, setPlan] = React.useState("");
  const [prescription, setPrescription] = React.useState("");
  const [printableRecord, setPrintableRecord] = React.useState<MedicalRecordListItem | null>(null);

  const profileForm = useForm<UpsertMedicalProfileInput>({
    resolver: zodResolver(upsertMedicalProfileSchema),
    defaultValues: {
      patient_id: detail.patient.id,
      blood_type:
        (detail.profile?.blood_type as UpsertMedicalProfileInput["blood_type"]) ?? "unknown",
      allergies: detail.profile?.allergies ?? "",
      medical_conditions: detail.profile?.medical_conditions ?? "",
      current_medications: detail.profile?.current_medications ?? "",
      notes: detail.profile?.notes ?? "",
    },
  });

  function onSaveProfile(values: UpsertMedicalProfileInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await upsertMedicalProfileAction(values);
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage("Profil medis pasien berhasil diperbarui.");
      router.refresh();
    });
  }

  function onCreateRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const formData = new FormData();
    formData.set("patient_id", detail.patient.id);
    formData.set("doctor_id", doctorId);
    formData.set("visit_date", visitDate);
    formData.set("subjective", subjective);
    formData.set("objective", objective);
    formData.set("assessment", assessment);
    formData.set("plan", plan);
    formData.set("prescription", prescription);
    for (const tooth of selectedTeeth) {
      formData.append("tooth_numbers", tooth);
    }
    const file = fileInputRef.current?.files?.[0];
    if (file) {
      formData.set("attachment", file);
    }

    startTransition(async () => {
      const result = await createMedicalRecordAction(formData);
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setSubjective("");
      setObjective("");
      setAssessment("");
      setPlan("");
      setPrescription("");
      setSelectedTeeth([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setStatusMessage("Catatan rekam medis kunjungan berhasil disimpan.");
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
        <Alert className="print:hidden">
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      ) : null}

      {printableRecord ? (
        <Card className="border-primary">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>{clinicName} — Resep &amp; Ringkasan Kontrol</CardTitle>
              <CardDescription>
                Tanggal Kunjungan: {printableRecord.visit_date}
                {printableRecord.doctor_name ? ` · ${printableRecord.doctor_name}` : ""}
              </CardDescription>
            </div>
            <div className="flex gap-2 print:hidden">
              <Button type="button" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>Cetak / PDF</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPrintableRecord(null)}
              >
                Tutup
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              Pasien: <strong>{detail.patient.full_name}</strong> ({detail.patient.phone})
            </p>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Diagnosis</p>
              <p>{printableRecord.assessment}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Tindakan &amp; Anjuran Kontrol
              </p>
              <p>{printableRecord.plan}</p>
            </div>
            {printableRecord.prescription ? (
              <div className="rounded-md border border-border bg-muted/20 p-3">
                <p className="text-xs font-semibold text-muted-foreground">Resep Obat (R/)</p>
                <p className="mt-1 whitespace-pre-line font-mono text-xs">
                  {printableRecord.prescription}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <VisualOdontogramBoard
        patientId={detail.patient.id}
        initialMap={detail.profile?.odontogram_map ?? {}}
      />

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Profil Medis Pasien</CardTitle>
          <CardDescription>
            Riwayat alergi, penyakit penyerta, dan obat rutin. Hanya dapat diakses oleh Dokter dan
            Admin Klinik.
          </CardDescription>
        </CardHeader>
        <Form {...profileForm}>
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} noValidate>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={profileForm.control}
                  name="blood_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Golongan Darah</FormLabel>
                      <FormControl>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          {...field}
                        >
                          {BLOOD_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {BLOOD_TYPE_LABELS[type]}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={profileForm.control}
                  name="allergies"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alergi Obat / Bahan</FormLabel>
                      <FormControl>
                        <Input placeholder="Contoh: Penisilin, Lateks, Tidak ada" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={profileForm.control}
                  name="medical_conditions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Riwayat Penyakit Penyerta</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Contoh: Hipertensi terkontrol, Diabetes, Asma"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={profileForm.control}
                  name="current_medications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Obat Rutin Saat Ini</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Contoh: Amlodipine 5mg, pengencer darah"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={profileForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Catatan Klinis Khusus (opsional)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Contoh: Pasien sensitif terhadap suara bur, perlu anestesi topikal."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="justify-end">
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending ? "Menyimpan..." : "Simpan Profil Medis"}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Catat Rekam Medis Kunjungan (SOAP)</CardTitle>
          <CardDescription>
            Tambahkan catatan pemeriksaan, tandai gigi pada odontogram FDI, dan unggah foto
            intraoral/rontgen privat bila perlu.
          </CardDescription>
        </CardHeader>
        <form onSubmit={onCreateRecord}>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="visit-date" className="text-sm font-medium">
                  Tanggal Kunjungan
                </label>
                <Input
                  id="visit-date"
                  type="date"
                  value={visitDate}
                  onChange={(event) => setVisitDate(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="emr-doctor" className="text-sm font-medium">
                  Dokter Pemeriksa
                </label>
                <select
                  id="emr-doctor"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={doctorId}
                  onChange={(event) => setDoctorId(event.target.value)}
                >
                  <option value="">Pilih dokter (opsional)</option>
                  {detail.doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <OdontogramPicker
              selectedTeeth={selectedTeeth}
              onChange={setSelectedTeeth}
              disabled={isPending}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="soap-s" className="text-sm font-medium">
                  S — Keluhan Utama (Subjective)
                </label>
                <Textarea
                  id="soap-s"
                  rows={3}
                  placeholder="Contoh: Gigi geraham kanan bawah ngilu saat minum dingin sejak 3 hari."
                  value={subjective}
                  onChange={(event) => setSubjective(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="soap-o" className="text-sm font-medium">
                  O — Pemeriksaan Klinis (Objective)
                </label>
                <Textarea
                  id="soap-o"
                  rows={3}
                  placeholder="Contoh: Karies dentin pada oklusal gigi 46, tes vitalitas (+), perkusi (-)."
                  value={objective}
                  onChange={(event) => setObjective(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="soap-a" className="text-sm font-medium">
                  A — Diagnosis (Assessment)
                </label>
                <Textarea
                  id="soap-a"
                  rows={3}
                  placeholder="Contoh: Pulpitis reversibel gigi 46."
                  value={assessment}
                  onChange={(event) => setAssessment(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="soap-p" className="text-sm font-medium">
                  P — Tindakan &amp; Rencana (Plan)
                </label>
                <Textarea
                  id="soap-p"
                  rows={3}
                  placeholder="Contoh: Tambalan komposit gigi 46, edukasi menyikat gigi, kontrol 6 bulan."
                  value={plan}
                  onChange={(event) => setPlan(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="emr-prescription" className="text-sm font-medium">
                Resep Obat / Anjuran Minum Obat (opsional — dapat dicetak)
              </label>
              <Textarea
                id="emr-prescription"
                rows={3}
                placeholder="Contoh:&#10;R/ Asam Mefenamat 500mg No. X — 3x1 tab sesudah makan bila nyeri&#10;R/ Obat Kumur Antiseptik 1 btl — 2x sehari"
                value={prescription}
                onChange={(event) => setPrescription(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="emr-attachment" className="text-sm font-medium">
                Lampiran Rontgen / Foto Intraoral (opsional, privat maks. 5 MB)
              </label>
              <Input
                ref={fileInputRef}
                id="emr-attachment"
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                disabled={isPending}
              />
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan catatan..." : "Simpan Rekam Medis"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Rekam Medis ({detail.records.length})</CardTitle>
          <CardDescription>
            Catatan klinis tersimpan secara kronologis dan tercatat pada audit log klinik.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {detail.records.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada catatan rekam medis untuk pasien ini.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {detail.records.map((record) => (
                <div key={record.id} className="space-y-2.5 py-4 first:pt-0 last:pb-0 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-foreground">{record.visit_date}</span>
                      {record.doctor_name ? (
                        <Badge variant="outline">{record.doctor_name}</Badge>
                      ) : null}
                      {record.tooth_numbers.length > 0 ? (
                        <Badge variant="secondary" className="font-mono text-xs">
                          Gigi: {record.tooth_numbers.join(", ")}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPrintableRecord(record);
                          setTimeout(() => window.print(), 150);
                        }}
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Cetak Resep / Kontrol</span>
                      </Button>
                      {record.attachment_signed_url ? (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={record.attachment_signed_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>Lihat Lampiran Privat</span>
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <dl className="grid gap-2 rounded-md bg-muted/20 p-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-muted-foreground">S (Keluhan)</dt>
                      <dd className="mt-0.5 text-foreground">{record.subjective}</dd>
                    </div>
                    {record.objective ? (
                      <div>
                        <dt className="font-semibold text-muted-foreground">O (Pemeriksaan)</dt>
                        <dd className="mt-0.5 text-foreground">{record.objective}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="font-semibold text-muted-foreground">A (Diagnosis)</dt>
                      <dd className="mt-0.5 text-foreground">{record.assessment}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-muted-foreground">P (Tindakan &amp; Plan)</dt>
                      <dd className="mt-0.5 text-foreground">{record.plan}</dd>
                    </div>
                    {record.prescription ? (
                      <div className="sm:col-span-2">
                        <dt className="font-semibold text-muted-foreground">Resep Obat (R/)</dt>
                        <dd className="mt-0.5 whitespace-pre-line font-mono text-foreground">
                          {record.prescription}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
