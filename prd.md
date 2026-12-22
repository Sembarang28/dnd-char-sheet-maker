# PRD — D&D 2024 Character Sheet Maker

## 1. Ringkasan Produk

**D&D 2024 Character Sheet Maker** adalah website berbasis SvelteKit untuk membantu pemain membuat, menyimpan, mengedit, dan mengekspor karakter Dungeons & Dragons 5e menggunakan aturan dan opsi karakter dari **Player’s Handbook 2024 (PHB2024)** serta **Xanathar’s Guide to Everything (XGE)**.

Produk harus memandu pengguna melalui proses pembuatan karakter langkah demi langkah, menghitung nilai turunan secara otomatis, memberi validasi terhadap pilihan yang tidak kompatibel, dan menghasilkan character sheet yang mudah dibaca serta dicetak.

Referensi UX dan struktur informasi utama: [5e.tools](https://5e.tools/index.html). Aplikasi ini mengambil inspirasi dari navigasi kategori, pencarian/filter konten, tooltip, generator ability score, penyimpanan lokal, dan pola source/versioning 5e.tools; aplikasi tidak menyalin kode, desain visual, atau database 5e.tools.

> Catatan lisensi: konten PHB2024/XGE yang dilindungi hak cipta tidak boleh disalin penuh ke dalam aplikasi tanpa izin. Implementasi harus menggunakan data yang memiliki lisensi, SRD/legal reference yang sesuai, atau konten yang dimasukkan dan dikonfigurasi oleh pengguna. Aplikasi boleh menyimpan nama opsi, metadata, aturan turunan, dan ringkasan pendek yang diizinkan lisensinya.

## 2. Tujuan dan Indikator Keberhasilan

### Tujuan

- Membuat karakter level 1–20 melalui alur yang mudah diikuti.
- Mengurangi kesalahan perhitungan ability modifier, proficiency, saving throw, skill, HP, AC, dan spellcasting.
- Menyediakan character sheet digital yang dapat diedit setelah karakter dibuat.
- Mendukung konten dari PHB2024 dan XGE secara terpisah sehingga sumber dan lisensi setiap opsi dapat dilacak.
- Menyediakan pengalaman yang nyaman di desktop, tablet, dan mobile.

### Indikator keberhasilan MVP

- Pengguna dapat menyelesaikan pembuatan karakter level 1 dengan validasi tanpa error blocking.
- Semua nilai turunan utama berubah otomatis ketika input dasarnya berubah.
- Pengguna dapat menyimpan minimal 10 karakter di browser dan membuka kembali karakter tersebut.
- Pengguna dapat mengunduh character sheet dalam format PDF atau format print-friendly.
- Alur pembuatan karakter dapat digunakan melalui keyboard dan memiliki label yang jelas untuk screen reader.

## 3. Target Pengguna

### Persona utama: pemain baru

Membutuhkan panduan dan penjelasan singkat tentang setiap pilihan, tanpa harus memahami seluruh aturan D&D terlebih dahulu.

### Persona sekunder: pemain berpengalaman

Membutuhkan proses cepat, kontrol manual atas nilai karakter, dukungan multiclass, dan kemampuan mengedit karakter secara langsung.

### Persona tambahan: Dungeon Master

Membutuhkan pembuatan beberapa karakter/NPC, duplikasi karakter, ekspor, dan data yang konsisten untuk digunakan di meja permainan.

## 4. Ruang Lingkup

### Termasuk dalam MVP

- Pembuatan karakter dengan wizard multi-step.
- Level 1–20 untuk satu class utama.
- Species, background, class, subclass sesuai dataset yang tersedia secara legal.
- Ability scores dengan metode standard array, point buy, dan roll/manual entry.
- Skill, saving throw, proficiency, equipment, HP, AC, initiative, speed, dan passive Perception.
- Daftar fitur class dan opsi pilihan yang relevan.
- Spellcasting dasar untuk class yang memilikinya.
- Penyimpanan lokal di browser.
- Edit character sheet setelah dibuat.
- Duplikasi dan penghapusan karakter.
- Ekspor print-friendly/PDF dan impor/ekspor JSON.
- Tema terang/gelap.
- Katalog referensi dengan pencarian global dan filter source/category.
- Tooltip untuk istilah aturan, modifier, prerequisite, dan nilai turunan.

### Di luar MVP

- Akun pengguna dan sinkronisasi cloud.
- Multiplayer atau collaborative editing.
- Marketplace konten resmi.
- Integrasi D&D Beyond atau VTT pihak ketiga.
- Pembelian atau distribusi salinan digital PHB2024/XGE.
- NPC builder khusus, encounter builder, inventory marketplace, dan combat tracker.
- Dukungan penuh multiclass dan homebrew editor tingkat lanjut, kecuali desain datanya sudah siap.
- Bestiary, adventure browser, loot generator, CR calculator, dan DM screen seperti kategori DM pada 5e.tools.

## 5. User Stories

- Sebagai pemain baru, saya ingin mengikuti langkah-langkah pembuatan karakter agar tidak bingung menentukan pilihan.
- Sebagai pemain, saya ingin memilih sumber konten agar hanya melihat opsi dari dataset yang saya izinkan.
- Sebagai pemain, saya ingin mengetahui alasan sebuah pilihan tidak valid agar bisa memperbaikinya.
- Sebagai pemain, saya ingin memasukkan ability score dengan beberapa metode resmi agar sesuai dengan meja permainan saya.
- Sebagai pemain, saya ingin nilai modifier, HP, AC, dan proficiency dihitung otomatis agar tidak perlu menghitung manual.
- Sebagai pemain, saya ingin menyimpan beberapa karakter agar dapat menggunakannya di sesi yang berbeda.
- Sebagai pemain, saya ingin mengedit karakter setelah naik level agar sheet tetap relevan.
- Sebagai DM, saya ingin menduplikasi karakter agar dapat membuat variasi dengan cepat.
- Sebagai pengguna, saya ingin mencetak atau mengunduh sheet agar bisa digunakan tanpa membuka website.

## 6. Alur Pengguna Utama

1. Pengguna membuka halaman daftar karakter.
2. Pengguna memilih **Buat karakter baru**.
3. Pengguna memilih sumber konten yang tersedia dan menyetujui catatan lisensi.
4. Wizard menampilkan langkah berikut:
   - Identitas: nama, alignment, pemain, deskripsi.
   - Species dan opsi turunannya.
   - Background dan pilihan fitur/background.
   - Class, level, dan subclass jika tersedia pada level tersebut.
   - Ability scores.
   - Proficiencies, skills, dan pilihan class.
   - Equipment dan currency.
   - Spells, cantrips, dan spellcasting ability jika relevan.
   - Review dan konfirmasi.
5. Pengguna melihat ringkasan perubahan dan error/warning sebelum menyimpan.
6. Sistem membuat character sheet.
7. Pengguna dapat mengedit, menaikkan level, menduplikasi, mengekspor, atau menghapus karakter.

Wizard harus menyimpan draft secara otomatis sehingga pengguna dapat keluar dan melanjutkan kembali tanpa kehilangan data.

## 7. Kebutuhan Fungsional

### 7.1 Character management

- Menampilkan daftar karakter dengan nama, level, class, species, tanggal diperbarui, dan sumber konten.
- Membuat, membaca, mengedit, menduplikasi, dan menghapus karakter.
- Konfirmasi sebelum penghapusan.
- Autosave draft dan indikator status penyimpanan.
- Mendukung undo sederhana pada input form atau pemulihan draft terakhir.
- Menyediakan mode quick-create dengan default legal untuk pengguna baru, lalu memungkinkan penyesuaian manual pada sheet.

### 7.2 Content source

- Setiap record konten memiliki `sourceId`, nama sumber, versi dataset, dan status lisensi.
- Pengguna dapat mengaktifkan/nonaktifkan source yang tersedia.
- Opsi dari source nonaktif tidak boleh muncul sebagai pilihan default.
- UI menampilkan label sumber pada opsi karakter.
- Dataset harus dapat diperbarui tanpa mengubah komponen UI.
- Source selector harus mendukung preset versi, misalnya `2024` dan `2014`, tanpa mencampur aturan antarversi secara diam-diam.
- Setiap entri harus memiliki source filter yang konsisten pada katalog species, class, feat, background, item, spell, dan feature.
- Jika sebuah opsi memiliki versi terbaru, UI harus menandai versi yang diprioritaskan dan menyediakan metadata versi lama bila memang didukung.

### 7.3 Catalog, search, dan reference UX

- Sediakan pencarian global yang dapat mencari nama entri dan kategori konten.
- Sediakan filter berdasarkan source, category, level, prerequisite, rarity/type, dan tag yang tersedia pada dataset.
- Hasil katalog harus mendukung sorting, pagination atau virtualized list, serta URL yang dapat dibagikan untuk entri yang aman dibagikan.
- Panel detail harus memiliki ringkasan, metadata source, prerequisite, related content, dan tombol “gunakan dalam karakter” bila konteksnya relevan.
- Tooltip wajib tersedia untuk istilah teknis dan nilai turunan; tooltip tidak boleh menjadi satu-satunya tempat untuk menampilkan informasi penting pada mobile atau screen reader.
- Deep-link dari feature, spell, item, atau feat ke entri terkait harus mempertahankan filter dan versi source.

### 7.4 Ability scores

- Metode: standard array, point buy, manual entry, dan roll dengan jumlah dadu yang dapat dikonfigurasi.
- Validasi batas nilai dan aturan point buy.
- Menampilkan score awal, bonus dari pilihan karakter, score akhir, dan modifier bila relevan.
- Mencegah duplikasi assignment yang tidak valid pada metode standard array.

### 7.5 Rules calculation

Sistem harus menghitung dan menampilkan sekurang-kurangnya:

- Ability modifier.
- Proficiency bonus berdasarkan level.
- Saving throw dan skill modifier.
- HP maksimum dan HP saat ini.
- Armor Class, initiative, speed, dan passive Perception.
- Spell save DC dan spell attack modifier.
- Jumlah spell slot/prepared spells sesuai aturan yang dimodelkan pada dataset.
- Efek proficiency, expertise, advantage/disadvantage, bonus, dan penalty dengan sumber yang dapat ditelusuri.

Perhitungan harus dipusatkan pada rules engine/pure functions agar dapat diuji tanpa bergantung pada komponen UI.

### 7.6 Equipment

- Memilih equipment dari paket class/background atau membeli/memasukkan item manual.
- Menampilkan quantity, weight, value, damage/AC, properties, dan notes sesuai data yang tersedia.
- Menjumlahkan berat dan currency.
- Menyediakan toggle attuned/equipped bila aturan item membutuhkannya.

### 7.7 Spells

- Menampilkan daftar spell berdasarkan class, level, source, dan filter.
- Memilih cantrip dan spell sesuai batas yang berlaku.
- Menyimpan prepared/known status.
- Menampilkan level spell, casting time, range, duration, components, dan ringkasan legal yang tersedia.
- Tidak menampilkan teks spell penuh yang tidak memiliki hak distribusi.

### 7.8 Character sheet

- Layout ringkas untuk overview: identitas, combat stats, ability scores, saving throws, skills, dan proficiency.
- Tab atau section terpisah untuk features, equipment, spells, notes, dan progression.
- Field yang boleh berubah saat bermain: HP current/temp, hit dice, death saves, spell slots, inspiration/heroic resource, dan notes.
- Menampilkan asal setiap nilai turunan melalui tooltip atau panel “mengapa nilai ini?”.

### 7.9 Export/import

- Ekspor ke halaman print-friendly dan PDF melalui browser print flow atau library yang disetujui.
- Ekspor JSON dengan schema version.
- Impor JSON dengan validasi schema, preview perubahan, dan penolakan file invalid.
- Tidak menyertakan data konten berlisensi secara berlebihan dalam file ekspor jika tidak diperlukan.

### 7.10 Penyimpanan lokal dan portabilitas

- MVP tidak memerlukan akun; karakter dan preferensi disimpan secara lokal pada browser, mengikuti pola local-first 5e.tools.
- Tampilkan peringatan bahwa data lokal dapat hilang jika storage browser dibersihkan atau pengguna memakai mode private/incognito.
- Sediakan backup melalui ekspor JSON dan tombol restore melalui impor JSON.
- Semua data pengguna harus disimpan lewat repository abstraction; implementasi awal dapat memakai IndexedDB dengan fallback yang aman.
- Berikan halaman Settings untuk mengelola source yang aktif, tema, preferensi, backup/restore, reset data, dan schema version.
- Reset data harus memerlukan konfirmasi eksplisit dan menjelaskan data yang akan dihapus.

## 8. Persyaratan Non-Fungsional

### Teknologi

- SvelteKit dengan TypeScript.
- Komponen UI modular dan state management yang mudah diuji.
- Gunakan SSR/prerender sesuai kebutuhan; kalkulasi karakter tidak boleh bergantung pada API eksternal untuk fungsi dasar.
- Gunakan `localStorage` atau IndexedDB untuk persistence MVP melalui abstraction layer agar dapat diganti dengan backend.
- Dataset aturan dipisahkan dari komponen presentasi, idealnya dalam file JSON/TypeScript tervalidasi schema.

### Kualitas

- Type checking dan lint harus lulus.
- Unit test untuk rules engine dan validasi input.
- Component test untuk wizard dan sheet.
- End-to-end test untuk membuat karakter, menyimpan, membuka kembali, dan mengekspor.
- Tidak ada error runtime saat halaman dimuat ulang pada draft valid.

### Aksesibilitas

- Target WCAG 2.2 AA untuk alur utama.
- Semua input memiliki label dan error message yang terhubung.
- Navigasi wizard dapat dilakukan dengan keyboard.
- Fokus keyboard terlihat dan tidak terperangkap secara tidak sengaja pada modal.
- Warna bukan satu-satunya cara untuk menyampaikan status.

### Performa dan keamanan

- First load dan navigasi utama tetap responsif pada perangkat mobile kelas menengah.
- Dataset besar harus difilter/search secara efisien.
- Validasi import harus dilakukan sebelum data masuk ke state utama.
- Jangan menggunakan `eval` atau mengeksekusi rule dari file yang tidak tepercaya.
- Sanitasi notes dan nama pengguna sebelum ditampilkan/di-render ke HTML atau PDF.

## 9. Model Data Awal

Contoh struktur inti:

```ts
type Character = {
	id: string;
	schemaVersion: number;
	name: string;
	playerName?: string;
	level: number;
	sourceIds: string[];
	species?: Selection;
	background?: Selection;
	class: ClassSelection;
	abilityScores: AbilityScores;
	proficiencies: ProficiencySelection[];
	equipment: InventoryItem[];
	spells?: Spellbook;
	derived: DerivedStats;
	playState: PlayState;
	notes?: string;
	createdAt: string;
	updatedAt: string;
};

type ContentRecord = {
	id: string;
	type: 'species' | 'background' | 'class' | 'subclass' | 'feat' | 'spell' | 'item';
	name: string;
	sourceId: string;
	version: string;
	prerequisites?: Requirement[];
	effects?: RuleEffect[];
	summary?: string;
};
```

Schema final harus memiliki migrasi versi agar karakter lama tetap dapat dibuka setelah dataset atau format berubah.

## 10. Struktur Halaman yang Disarankan

- `/` — daftar karakter dan CTA membuat karakter.
- `/characters/new` — wizard pembuatan karakter.
- `/characters/[id]` — character sheet.
- `/characters/[id]/edit` — editor karakter.
- `/characters/[id]/level-up` — alur level up.
- `/about` — informasi aplikasi, sumber dataset, dan catatan lisensi.
- `/reference` — katalog referensi rules/content dengan search dan filter.
- `/reference/[type]/[id]` — detail satu entri reference dengan metadata source dan related content.
- `/settings` — preferensi UI, source content, impor/ekspor, dan data lokal.

Komponen penting:

- `CharacterCard`
- `CharacterWizard`
- `WizardProgress`
- `SelectionPanel`
- `AbilityScoreBuilder`
- `DerivedStatsPanel`
- `EquipmentEditor`
- `SpellbookEditor`
- `CharacterSheet`
- `ValidationSummary`
- `SourceBadge`
- `GlobalSearch`
- `SourceFilter`
- `ContentCatalog`
- `ContentDetailPanel`
- `RuleTooltip`

## 11. Validasi dan Error Handling

- Bedakan `error` yang mencegah penyimpanan dari `warning` yang masih boleh dikonfirmasi pengguna.
- Tampilkan error dekat field dan ringkasan error di bagian atas langkah.
- Contoh error: ability score belum lengkap, pilihan tidak memenuhi prerequisite, jumlah skill choice tidak sesuai, equipment konflik, atau file impor invalid.
- Jangan menghapus data pengguna ketika import gagal.
- Jika dataset tidak ditemukan, tampilkan fallback yang informatif dan jangan membuat karakter dalam kondisi ambigu.

## 12. Acceptance Criteria MVP

- [ ] Pengguna dapat membuat karakter baru melalui wizard sampai halaman review.
- [ ] Wizard mencegah pengguna menyelesaikan langkah wajib yang belum valid.
- [ ] Species, background, class, dan opsi lain menampilkan source badge.
- [ ] Perubahan ability score memperbarui modifier, saving throw, skill terkait, HP/AC/initiative bila relevan.
- [ ] Karakter tersimpan setelah refresh dan dapat dibuka kembali.
- [ ] Pengguna dapat mengedit minimal identitas, ability score, equipment, notes, HP, dan spell state.
- [ ] Pengguna dapat menduplikasi dan menghapus karakter dengan konfirmasi.
- [ ] Print view menghasilkan sheet yang terbaca dalam ukuran A4/Letter.
- [ ] JSON import/export menggunakan schema version dan validasi.
- [ ] Katalog reference memiliki search, filter source/category, deep-link, dan tooltip yang usable di mobile.
- [ ] Pengguna mendapat peringatan dan dapat melakukan backup sebelum reset data lokal.
- [ ] Unit test mencakup kalkulasi modifier, proficiency bonus, skill, AC, HP, dan spell DC.
- [ ] E2E test mencakup happy path pembuatan karakter dan reload.
- [ ] Tidak ada konten PHB2024/XGE yang didistribusikan melebihi izin/lisensi dataset.

## 13. Rencana Implementasi Bertahap

### Fase 1 — Fondasi

- Definisikan schema data, source registry, storage abstraction, dan rules engine dasar.
- Bangun layout, routing, theme, dan komponen form reusable.

### Fase 2 — Character builder

- Implementasikan wizard identitas, source, species, background, class, dan ability scores.
- Tambahkan validasi, autosave draft, dan review step.

### Fase 3 — Character sheet

- Implementasikan derived stats, skills, saving throws, equipment, notes, dan play state.
- Tambahkan editor karakter dan level up dasar.

### Fase 4 — Spells dan export

- Implementasikan spellbook, filter dataset, print view, PDF flow, serta JSON import/export.

### Fase 5 — Hardening

- Tambahkan unit/component/E2E test, accessibility audit, performance pass, migrasi schema, dan dokumentasi dataset/lisensi.

## 14. Risiko dan Keputusan Terbuka

- **Lisensi konten:** tetapkan dataset mana yang legal untuk didistribusikan sebelum implementasi konten.
- **Kompleksitas aturan:** mulai dengan aturan yang eksplisit dan dapat diuji; jangan hardcode seluruh teks buku ke komponen.
- **Multiclass:** putuskan apakah ditunda setelah MVP atau disiapkan sejak schema awal.
- **Persistence:** gunakan local-first untuk MVP, tetapi isolasikan repository agar backend dapat ditambahkan.
- **PDF:** tentukan apakah browser print sudah cukup atau membutuhkan generator PDF dengan template khusus.
- **Homebrew:** tentukan apakah hanya input manual pada MVP atau disediakan editor dataset.
- **Perbedaan versi:** dataset harus memiliki versioning dan migration strategy agar perubahan aturan tidak merusak karakter lama.
- **Ketergantungan referensi:** 5e.tools menjadi referensi UX/information architecture, bukan endpoint runtime atau sumber yang di-scrape. Dataset aplikasi harus dikelola dan dilisensikan secara mandiri.
- **Versi rules:** mode `2024` dan `2014` perlu dipisahkan pada dataset dan UI; karakter menyimpan ruleset yang dipakai saat dibuat.
- **Local-first:** local storage praktis untuk MVP, tetapi backup JSON harus diperlakukan sebagai fitur wajib karena tidak ada pemulihan akun.

## 15. Definition of Done

Fitur dianggap selesai jika implementasinya memiliki tipe data yang jelas, validasi input, state yang aman terhadap reload, test yang relevan, UI responsif dan accessible, dokumentasi singkat, serta tidak melanggar batas lisensi konten yang digunakan.

## 16. Referensi Produk

- **5e.tools:** https://5e.tools/index.html

Pola yang dijadikan acuan:

- Navigasi konten berdasarkan peran/kategori: Players, Rules, dan Dungeon Masters.
- Katalog entri seperti species, classes, feats, backgrounds, items, spells, rules, dan conditions.
- Search/filter yang memudahkan pengguna menemukan entri dari banyak source.
- Tooltip dan panel detail untuk mengurangi kebutuhan berpindah halaman.
- Generator ability score/stat sebagai utilitas pendukung character builder.
- Penyimpanan lokal tanpa akun, disertai kemampuan backup data melalui Settings.
- Versioning ruleset/source dan pemisahan versi 2014/2024.

Referensi tersebut digunakan untuk keputusan produk dan pengalaman pengguna saja. Sebelum dataset PHB2024/XGE dimasukkan, tim wajib memeriksa izin distribusi dan membuat manifest source yang mendokumentasikan asal, versi, lisensi, dan batas penggunaan setiap record.
