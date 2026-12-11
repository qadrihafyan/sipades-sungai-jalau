-- Data awal (demo). Akun staf dibuat lewat backend/scripts/create_staff.py (bukan di SQL).
insert into pengaturan_desa (id, nama_desa, kecamatan, kabupaten, provinsi, alamat, nama_kades, jam_layanan)
values (1, 'Sungai Jalau', 'Kampar Utara', 'Kampar', 'Riau',
        'Jl. Poros Desa Sungai Jalau, Kec. Kampar Utara, Kab. Kampar, Provinsi Riau',
        'H. Ahmad Zulkifli, S.Sos', 'Senin - Jumat, 08.00 - 15.00 WIB')
on conflict (id) do nothing;

insert into jenis_surat (kode, nama, urutan) values
  ('SKU',      'Surat Keterangan Usaha (SKU)', 1),
  ('SKTM',     'Surat Keterangan Tidak Mampu (SKTM)', 2),
  ('DOMISILI', 'Surat Keterangan Domisili', 3),
  ('KTP_KK',   'Surat Pengantar KTP / KK', 4),
  ('KELAHIRAN','Surat Keterangan Kelahiran', 5)
on conflict (kode) do nothing;

insert into penduduk (nik, no_kk, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, pekerjaan, dusun, alamat) values
 ('1401041205900001','1401040101150001','Budi Santoso','Kampar','1990-05-12','Laki-laki','Islam','Petani / Pekebun','Dusun I Sungai Jalau','Jl. Poros Desa Sungai Jalau RT 01/RW 01'),
 ('1401045508950002','1401040101150002','Siti Aminah','Bangkinang','1995-08-15','Perempuan','Islam','Wiraswasta','Dusun II Pulau Tengah','Jl. Melati Desa Sungai Jalau RT 02/RW 01'),
 ('1401042011880003','1401040101150003','Hendri Saputra','Sungai Jalau','1988-11-20','Laki-laki','Islam','Karyawan Swasta','Dusun III Tanjung Harapan','Jl. Lintas Kampar Utara RT 03/RW 02')
on conflict (nik) do nothing;

insert into permohonan_surat (no_resi, no_surat_resmi, nik, jenis_surat, keperluan, no_hp, status, keterangan_admin, tanggal_selesai) values
 ('RESI-261201-A7K2','470/101/DS-SJ/2026','1401041205900001','Surat Keterangan Usaha (SKU)','Pengajuan Kredit Usaha Rakyat (KUR) Bank Riau Kepri','081275112233','Selesai','Surat telah ditandatangani Kepala Desa, silakan diambil di loket.', now()),
 ('RESI-261202-M4Q9', null,'1401045508950002','Surat Keterangan Domisili','Persyaratan administrasi pendaftaran sekolah anak','085265448899','Diproses','Sedang verifikasi berkas KK oleh Kaur Pelayanan.', null)
on conflict (no_resi) do nothing;

insert into nomor_surat_counter (tahun, terakhir) values (2026, 101) on conflict (tahun) do nothing;
