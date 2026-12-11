-- Fungsi atomik untuk perubahan status surat. Dipanggil backend lewat RPC (service_role).
-- Aturan alur status (siapa boleh ke mana) divalidasi di backend; fungsi ini menjamin
-- atomisitas: kunci baris, cek status saat ini (optimistic concurrency), penomoran, dan riwayat.

create or replace function ubah_status_surat(
  p_id         uuid,
  p_dari       status_surat,
  p_ke         status_surat,
  p_keterangan text,
  p_staf       uuid
) returns permohonan_surat
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row   permohonan_surat;
  v_cfg   pengaturan_desa;
  v_tahun int := extract(year from (now() at time zone 'Asia/Jakarta'))::int;
  v_urut  int;
  v_nomor text;
begin
  select * into v_row from permohonan_surat where id = p_id for update;
  if not found then
    raise exception 'SURAT_TIDAK_ADA' using errcode = 'P0002';
  end if;
  if v_row.status <> p_dari then
    raise exception 'STATUS_BERUBAH' using errcode = 'P0001';
  end if;

  if p_ke = 'Selesai' and v_row.no_surat_resmi is null then
    select * into v_cfg from pengaturan_desa where id = 1;
    insert into nomor_surat_counter (tahun, terakhir) values (v_tahun, 1)
      on conflict (tahun) do update set terakhir = nomor_surat_counter.terakhir + 1
      returning terakhir into v_urut;
    v_nomor := v_cfg.kode_klasifikasi || '/' || lpad(v_urut::text, 3, '0') || '/' || v_cfg.kode_desa || '/' || v_tahun;
  else
    v_nomor := v_row.no_surat_resmi;
  end if;

  update permohonan_surat
     set status          = p_ke,
         keterangan_admin = p_keterangan,
         no_surat_resmi  = v_nomor,
         tanggal_selesai = case when p_ke = 'Selesai' then now() else null end,
         diproses_oleh   = p_staf
   where id = p_id
   returning * into v_row;

  insert into riwayat_status (surat_id, dari, ke, keterangan, oleh)
  values (p_id, p_dari, p_ke, p_keterangan, p_staf);

  return v_row;
end;
$$;

revoke all on function ubah_status_surat(uuid, status_surat, status_surat, text, uuid) from public, anon, authenticated;
grant execute on function ubah_status_surat(uuid, status_surat, status_surat, text, uuid) to service_role;
