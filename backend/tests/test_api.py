def test_public_info_and_stats(client):
    info = client.get("/api/public/info").json()
    assert info["nama_desa"] == "Sungai Jalau" and {"kode": "SKU", "nama": "Surat Keterangan Usaha (SKU)"} in info["jenis_surat"]
    assert client.get("/api/public/statistik").json() == {"penduduk": 2, "permohonan": 0, "selesai": 0}


def test_ajukan_and_lacak_masks_personal_data(client, ajukan):
    r = ajukan()
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["nama"] == "Budi S." and body["status"] == "Menunggu"
    by_resi = client.get("/api/public/lacak", params={"kode": body["no_resi"].lower()}).json()
    assert len(by_resi) == 1 and "nik" not in by_resi[0] and "no_hp" not in by_resi[0]
    assert client.get("/api/public/lacak", params={"kode": "1401041205900001"}).json()[0]["no_resi"] == body["no_resi"]


def test_ajukan_validation(client, ajukan):
    assert ajukan(nik="123").status_code == 422
    assert ajukan(hp="12345").status_code == 422
    assert ajukan(keperluan="pendek").status_code == 422
    assert ajukan(jenis="NGAWUR").status_code == 422
    unknown = ajukan(nik="9999999999999999")
    assert unknown.status_code == 404
    assert client.get("/api/public/lacak", params={"kode": "bukan-resi"}).status_code == 422


def test_admin_requires_valid_staff_token(client):
    assert client.get("/api/admin/ringkasan").status_code == 401
    assert client.get("/api/admin/ringkasan", headers={"Authorization": "Bearer salah"}).status_code == 401
    assert client.get("/api/admin/ringkasan", headers={"Authorization": "Bearer token-warga"}).status_code == 403


def test_full_workflow_with_numbering_and_history(client, ajukan, auth):
    ids = []
    for _ in range(2):
        resi = ajukan().json()["no_resi"]
        row = client.get("/api/admin/permohonan", headers=auth, params={"q": resi}).json()["items"][0]
        ids.append(row["id"])

    assert client.get("/api/admin/ringkasan", headers=auth).json()["Menunggu"] == 2
    # tidak boleh melompat Menunggu -> Selesai, dan tidak boleh dicetak sebelum selesai
    assert client.post(f"/api/admin/permohonan/{ids[0]}/status", headers=auth, json={"status": "Selesai"}).status_code == 422
    assert client.get(f"/api/admin/permohonan/{ids[0]}/cetak", headers=auth).status_code == 409

    nomor = []
    for sid in ids:
        assert client.post(f"/api/admin/permohonan/{sid}/status", headers=auth, json={"status": "Diproses", "keterangan": "Verifikasi KK"}).status_code == 200
        d = client.post(f"/api/admin/permohonan/{sid}/status", headers=auth, json={"status": "Selesai", "keterangan": "Silakan ambil di loket"}).json()
        nomor.append(d["no_surat_resmi"])
        assert [h["ke"] for h in d["riwayat"]] == ["Diproses", "Selesai"] and d["transisi_berikut"] == []
    assert nomor[0].split("/")[1] == "001" and nomor[1].split("/")[1] == "002"  # berurutan, bukan acak
    assert nomor[0].startswith("470/") and "/DS-SJ/" in nomor[0]

    # status final tidak bisa diubah lagi
    assert client.post(f"/api/admin/permohonan/{ids[0]}/status", headers=auth, json={"status": "Diproses"}).status_code == 422
    cetak = client.get(f"/api/admin/permohonan/{ids[0]}/cetak", headers=auth).json()
    assert cetak["penduduk"]["nama"] == "Budi Santoso" and cetak["desa"]["nama_kades"].startswith("H. Ahmad")
    assert client.get("/api/public/statistik").json()["selesai"] == 2


def test_rejection_needs_reason(client, ajukan, auth):
    resi = ajukan().json()["no_resi"]
    sid = client.get("/api/admin/permohonan", headers=auth, params={"q": resi}).json()["items"][0]["id"]
    assert client.post(f"/api/admin/permohonan/{sid}/status", headers=auth, json={"status": "Ditolak"}).status_code == 422
    ok = client.post(f"/api/admin/permohonan/{sid}/status", headers=auth, json={"status": "Ditolak", "keterangan": "Berkas tidak lengkap"})
    assert ok.status_code == 200 and ok.json()["status"] == "Ditolak"


def test_concurrent_status_change_is_conflict(client, repo, ajukan, auth):
    resi = ajukan().json()["no_resi"]
    sid = client.get("/api/admin/permohonan", headers=auth, params={"q": resi}).json()["items"][0]["id"]
    original = repo.get_permohonan
    def stale(i):  # petugas lain mengubah status tepat setelah dibaca
        row = original(i)
        repo.surat[i]["status"] = "Diproses"
        return row
    repo.get_permohonan = stale
    r = client.post(f"/api/admin/permohonan/{sid}/status", headers=auth, json={"status": "Diproses"})
    assert r.status_code == 409


def test_penduduk_crud_and_protection(client, ajukan, auth):
    new = {"nik": "1401042011880003", "no_kk": "1401040101150003", "nama": "Hendri Saputra", "tempat_lahir": "Sungai Jalau",
           "tanggal_lahir": "1988-11-20", "jenis_kelamin": "Laki-laki", "agama": "Islam", "pekerjaan": "Karyawan Swasta",
           "dusun": "Dusun III", "alamat": "Jl. Lintas Kampar Utara RT 03/RW 02"}
    assert client.post("/api/admin/penduduk", headers=auth, json=new).status_code == 201
    assert client.post("/api/admin/penduduk", headers=auth, json=new).status_code == 409
    assert client.post("/api/admin/penduduk", headers=auth, json={**new, "nik": "12"}).status_code == 422
    assert client.post("/api/admin/penduduk", headers=auth, json={**new, "nik": "1401042011880004", "tanggal_lahir": "2999-01-01"}).status_code == 422

    upd = {k: v for k, v in new.items() if k != "nik"} | {"pekerjaan": "Wiraswasta"}
    assert client.put(f"/api/admin/penduduk/{new['nik']}", headers=auth, json=upd).json()["pekerjaan"] == "Wiraswasta"
    assert client.put("/api/admin/penduduk/0000000000000000", headers=auth, json=upd).status_code == 404

    res = client.get("/api/admin/penduduk", headers=auth, params={"q": "hendri"}).json()
    assert res["total"] == 1 and "Dusun III" in client.get("/api/admin/dusun", headers=auth).json()

    ajukan(nik="1401041205900001")  # penduduk yang punya surat tidak boleh terhapus
    assert client.delete("/api/admin/penduduk/1401041205900001", headers=auth).status_code == 409
    assert client.delete(f"/api/admin/penduduk/{new['nik']}", headers=auth).status_code == 204
    assert client.delete(f"/api/admin/penduduk/{new['nik']}", headers=auth).status_code == 404
