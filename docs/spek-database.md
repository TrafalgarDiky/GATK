1. Tabel users berfungsi: menyimpan data pengguna sistem, seperti staff, admin, dan petugas.
   Nama Field Tipe Data Key Keterangan
   id_user varchar PK ID unik pengguna
   nama_user varchar - Nama pengguna
   email varchar Unique Email pengguna
   divisi varchar - Divisi pengguna
   password_hash varchar - Password yang sudah dienkripsi
   role varchar - Role pengguna: STAFF, ADMIN, PETUGAS
   status_akun varchar - Status akun pengguna
   reset_password_token varchar - Token untuk reset password
   reset_password_expires timestamp - Waktu kedaluwarsa token reset password
   Must_change_password boolean - Penanda user wajib mengganti password setelah login
   created_at timestamp - Waktu data dibuat
   updated_at timestamp - Waktu data diperbarui
2. Tabel barang berfungsi: menyimpan data barang ATK.
   Nama Field Tipe Data Key Keterangan
   id_barang varchar PK ID unik barang
   kode_barang varchar Unique Kode barang
   nama_barang varchar - Nama barang
   deskripsi text - Deskripsi barang
   satuan varchar - Satuan barang
   stok int - Jumlah stok barang
   stok_minimum int - Batas minimum stok
   gambar_url varchar - Lokasi gambar barang
   created_at timestamp - Waktu data dibuat
   updated_at timestamp - Waktu data diperbarui
3. Tabel permintaan berfungsi: menyimpan data utama permntaan ATK dari staff.
   Nama Field Tipe Data Key Keterangan
   id_permintaan varchar PK ID unik permintaan
   kode_permintaan varchar Unique Kode permintaan
   peminta_id varchar FK Mengacu ke users.id_user
   status_admin varchar - Status permintaan dari sisi admin
   approved_by varchar FK Mengacu ke users.id_user sebagai admin yang menyetujui/menolak
   approved_at timestamp - Waktu permintaan diproses admin
   catatan_admin text - Catatan dari admin
   assigned_admin_id varchar FK Mengacu ke users.id_user sebagai admin yang menangani
   locked_at timestamp - Waktu permintaan dikunci/diproses admin
   created_at timestamp - Waktu data dibuat
   updated_at timestamp - Waktu data diperbarui
4. Tabel permintaan_item berfungsi: menyimpan detail barang yang diminta dalam satu permintaan.
   Nama Field Tipe Data Key Keterangan
   id_permintaan_item varchar PK ID unik item permintaan
   permintaan_id varchar FK Mengacu ke permintaan.id_permintaan
   barang_id varchar FK Mengacu ke barang.id_barang
   jumlah_diminta int - Jumlah barang yang diminta
   created_at timestamp - Waktu data dibuat
5. Tabel tugas_petugas berfungsi: menyimpan tugas dstribusi barang untuk petugas.
   Nama Field Tipe Data Key Keterangan
   id_tugas_petugas varchar PK ID unik tugas petugas
   permintaan_id varchar FK Mengacu ke permintaan.id_permintaan
   petugas_id varchar FK Mengacu ke users.id_user sebagai petugas
   lokasi_tujuan varchar - Lokasi tujuan distribusi barang
   status_tugas varchar - Status tugas petugas
   dibuat_otomatis boolean - Penanda tugas dibuat otomatis oleh sistem
   created_at timestamp - Waktu data dibuat
   updated_at timestamp - Waktu data diperbarui
6. Tabel devices_tokens berfungsi: menyimpan token perangkat pengguna untuk kebutuhan aplikasi mobil/notifikasi.
   Nama Field Tipe Data Key Keterangan
   id_device_token varchar PK ID unik token perangkat
   user_id varchar FK Mengacu ke users.id_user
   token varchar Unique Token perangkat
   platform varchar - Platform perangkat, contoh android
   created_at timestamp - Waktu data dibuat
   updated_at timestamp - Waktu data diperbarui
7. Tabel stok_masuk berfungsi: meyimpan data barang masuk atau penambahan stok.
   Nama Field Tipe Data Key Keterangan
   id_stok_masuk varchar PK ID unik stok masuk
   barang_id varchar FK Mengacu ke barang.id_barang
   jumlah_masuk int - Jumlah barang yang masuk
   sumber varchar - Sumber barang masuk
   tanggal timestamp - Tanggal barang masuk
   admin_id varchar FK Mengacu ke users.id_user sebagai admin pencatat
   created_at timestamp - Waktu data dibuat
8. Tabel log_stok berfungsi: menyimpan riwayat perubahan stok barang.
   Nama Field Tipe Data Key Keterangan
   id_log_stok varchar PK ID unik log stok
   barang_id varchar FK Mengacu ke barang.id_barang
   perubahan int - Jumlah perubahan stok, bisa bertambah atau berkurang
   jenis varchar - Jenis log: APPROVE, RESTOCK, PENYESUAIAN
   referensi_id varchar - ID sumber perubahan stok, bukan FK langsung
   keterangan text - Keterangan perubahan stok
   admin_id varchar FK Mengacu ke users.id_user sebagai admin pencatat
   created_at timestamp - Waktu data dibuat
