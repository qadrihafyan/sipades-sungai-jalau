import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { AGAMA } from "@/lib/constants";
import { onlyDigits } from "@/lib/format";
import type { Penduduk } from "@/lib/types";

const EMPTY: Penduduk = { nik: "", no_kk: "", nama: "", tempat_lahir: "", tanggal_lahir: "", jenis_kelamin: "Laki-laki", agama: "Islam", pekerjaan: "", dusun: "", alamat: "" };

function validate(f: Penduduk, editing: boolean) {
  const e: Partial<Record<keyof Penduduk, string>> = {};
  if (!editing && !/^\d{16}$/.test(f.nik)) e.nik = "NIK harus 16 digit angka.";
  if (!/^\d{16}$/.test(f.no_kk)) e.no_kk = "No. KK harus 16 digit angka.";
  (["nama", "tempat_lahir", "pekerjaan", "dusun"] as const).forEach((k) => { if (f[k].trim().length < 2) e[k] = "Wajib diisi."; });
  if (!f.tanggal_lahir) e.tanggal_lahir = "Wajib diisi.";
  else if (new Date(f.tanggal_lahir) > new Date()) e.tanggal_lahir = "Tidak boleh di masa depan.";
  if (f.alamat.trim().length < 5) e.alamat = "Alamat minimal 5 karakter.";
  return e;
}

export function PendudukForm({ open, initial, onClose }: { open: boolean; initial: Penduduk | null; onClose: () => void }) {
  // `key` pada pemanggil mereset state saat membuka data berbeda.
  const editing = !!initial;
  const qc = useQueryClient();
  const [f, setF] = useState<Penduduk>(initial ?? EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Penduduk, string>>>({});
  const set = <K extends keyof Penduduk>(k: K, v: Penduduk[K]) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const save = useMutation({
    mutationFn: () => editing
      ? api<Penduduk>(`/api/admin/penduduk/${initial!.nik}`, { method: "PUT", auth: true, body: { ...f, nik: undefined } })
      : api<Penduduk>("/api/admin/penduduk", { method: "POST", auth: true, body: f }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["penduduk"] }); qc.invalidateQueries({ queryKey: ["dusun"] }); qc.invalidateQueries({ queryKey: ["stat"] }); onClose(); },
    onError: (e) => { if (e instanceof ApiError && Object.keys(e.fields).length) setErrors(e.fields as typeof errors); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = validate(f, editing);
    setErrors(v);
    if (Object.keys(v).length === 0) save.mutate();
  }

  const apiErr = save.error && !Object.keys((save.error as ApiError).fields ?? {}).length ? save.error.message : null;

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Ubah data penduduk" : "Tambah penduduk"} wide>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {apiErr && <div className="sm:col-span-2"><Alert>{apiErr}</Alert></div>}
        <Input label="NIK" inputMode="numeric" value={f.nik} disabled={editing} error={errors.nik} onChange={(e) => set("nik", onlyDigits(e.target.value))} />
        <Input label="No. KK" inputMode="numeric" value={f.no_kk} error={errors.no_kk} onChange={(e) => set("no_kk", onlyDigits(e.target.value))} />
        <div className="sm:col-span-2"><Input label="Nama lengkap" value={f.nama} error={errors.nama} onChange={(e) => set("nama", e.target.value)} /></div>
        <Input label="Tempat lahir" value={f.tempat_lahir} error={errors.tempat_lahir} onChange={(e) => set("tempat_lahir", e.target.value)} />
        <Input label="Tanggal lahir" type="date" value={f.tanggal_lahir} error={errors.tanggal_lahir} onChange={(e) => set("tanggal_lahir", e.target.value)} />
        <Select label="Jenis kelamin" value={f.jenis_kelamin} onChange={(e) => set("jenis_kelamin", e.target.value as Penduduk["jenis_kelamin"])}>
          <option>Laki-laki</option><option>Perempuan</option>
        </Select>
        <Select label="Agama" value={f.agama} onChange={(e) => set("agama", e.target.value)}>{AGAMA.map((a) => <option key={a}>{a}</option>)}</Select>
        <Input label="Pekerjaan" value={f.pekerjaan} error={errors.pekerjaan} onChange={(e) => set("pekerjaan", e.target.value)} />
        <Input label="Dusun" value={f.dusun} error={errors.dusun} onChange={(e) => set("dusun", e.target.value)} />
        <div className="sm:col-span-2"><Input label="Alamat lengkap" value={f.alamat} error={errors.alamat} onChange={(e) => set("alamat", e.target.value)} /></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="secondary" onClick={onClose}>Batal</Button>
          <Button type="submit" loading={save.isPending}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
}
