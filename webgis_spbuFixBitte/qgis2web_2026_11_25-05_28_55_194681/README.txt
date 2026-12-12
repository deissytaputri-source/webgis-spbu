# README – WebGIS SPBU & Pertashop Banjar Bakula

## Menjalankan peta

Untuk melihat peta 2D, buka `qgis2web_2026_11_25-05_28_55_194681/index.html`.
Halaman visualisasi 3D tersedia di `3d/index.html`. Unggah seluruh folder
`webgis_spbuFixBitte` ke hosting web agar tautan aset dan perpindahan 2D/3D berfungsi.

Sebagian basemap dan layer bangunan 3D memerlukan koneksi internet.

## Akses GPS

Browser hanya memberikan akses Geolocation API pada secure context. Untuk
pengujian di perangkat HP, sajikan aplikasi melalui HTTPS dengan sertifikat
valid dan izinkan akses lokasi saat browser memintanya. `localhost` biasanya
juga dianggap aman untuk pengujian pada perangkat yang sama, tetapi bukan
pengganti HTTPS ketika diakses dari HP lain. Membuka file lokal atau memakai
HTTP biasa tidak menjamin GPS tersedia; peta tetap menampilkan rekomendasi
berdasarkan pusat peta dan menjelaskan sumber jaraknya.

Jangan mengandalkan perubahan kode untuk melewati pembatasan secure context
atau izin lokasi browser.
