import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useInfo } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { api, ApiError } from "@/lib/api";
import { onlyDigits } from "@/lib/format";
import type { PermohonanDibuat } from "@/lib/types";
import { Ticket } from "./Ticket";

interface Form { nik: string; jenis_surat: string; no_hp: string; keperluan: string }

function validate(f: Form): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!/^\d{16}$/.test(f.nik)) e.nik = "NIK harus 16 digit angka.";
  if (!f.jenis_surat) e.jenis_surat = "Pilih jenis surat.";
  if (!/^(\+62|62|0)8[\d\s-]{8,14}$/.test(f.no_hp.trim())) e.no_hp = "Gunakan nomor seluler Indonesia, mis. 081234567890.";
  if (f.keperluan.trim().length < 10) e.keperluan = "Jelaskan keperluan minimal 10 karakter.";
  return e;
}

export function AjukanPage() {
  const info = useInfo();
  const [params] = useSearchParams();
  const [form, setForm] = useState<Form>({ nik: "", jenis_surat: params.get("jenis") ?? "", no_hp: "", keperluan: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const send = useMutation({
    mutationFn: (f: Form) => api<PermohonanDibuat>("/api/public/permohonan", { method: "POST", body: f }),
    onError: (e) => { if (e instanceof ApiError && Object.keys(e.fields).length) setErrors(e.fields as Partial<Record<keyof Form, string>>); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length === 0) send.mutate({ ...form, keperluan: form.keperluan.trim() });
  }

  if (send.data) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="mb-6 text-center text-3xl font-bold text-river-900">Pengajuan diterima</h1>
        <Ticket data={send.data} desa={info.data?.nama_desa ?? "Sungai Jalau"} />
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1fr_320px]">
      <form onSubmit={submit} noValidate className="space-y-4 rounded-xl bg-white p-6 shadow-card ring-1 ring-ink-100">
        <div>
          <h1 className="text-2xl font-bold">Ajukan surat</h1>
          <p className="text-sm text-ink-500">Semua kolom wajib diisi.</p>
        </div>
        {send.error && !Object.keys((send.error as ApiError).fields ?? {}).length && <Alert>{send.error.message}</Alert>}
        <Input label="NIK pemohon" inputMode="numeric" autoComplete="off" value={form.nik} error={errors.nik}
          hint="16 digit, sesuai data kependudukan desa." onChange={(e) => set("nik", onlyDigits(e.target.value))} />
        <Select label="Jenis surat" value={form.jenis_surat} error={errors.jenis_surat} onChange={(e) => set("jenis_surat", e.target.value)}>
          <option value="">Pilih jenis surat…</option>
          {info.data?.jenis_surat.map((j) => <option key={j.kode} value={j.kode}>{j.nama}</option>)}
        </Select>
        <Input label="Nomor HP / WhatsApp aktif" inputMode="tel" placeholder="081234567890" value={form.no_hp} error={errors.no_hp}
          onChange={(e) => set("no_hp", e.target.value.replace(/[^\d+\s-]/g, "").slice(0, 18))} />
        <Textarea label="Keperluan" maxLength={500} value={form.keperluan} error={errors.keperluan}
          placeholder="Contoh: persyaratan pendaftaran sekolah anak" onChange={(e) => set("keperluan", e.target.value)} />
        <Button type="submit" loading={send.isPending} className="w-full">Kirim permohonan</Button>
      </form>

      <aside className="space-y-3 text-sm text-ink-700">
        <div className="rounded-lg bg-river-50 p-5 ring-1 ring-river-100">
          <h2 className="mb-2 text-base font-bold text-river-900">Sebelum mengajukan</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>NIK Anda harus sudah terdata di desa. Jika belum, datang ke kantor desa.</li>
            <li>Nomor HP dipakai petugas jika perlu menghubungi Anda.</li>
            <li>Bawa KTP dan KK asli saat mengambil surat.</li>
          </ul>
        </div>
        <p className="px-1">{info.data?.jam_layanan}</p>
      </aside>
    </div>
  );
}
