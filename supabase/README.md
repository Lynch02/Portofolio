# Supabase untuk komentar portofolio

## Siapkan project

1. Buat project di Supabase.
2. Buka **SQL Editor**, jalankan seluruh isi `schema.sql`.
3. Dari **Project Settings → API**, salin Project URL dan publishable/anon key.
4. Buat file `.env.local` di root proyek berdasarkan `.env.example`, lalu isi:

   ```env
   VITE_SUPABASE_URL=https://<project-id>.supabase.co
   VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
   ```

5. Jalankan `npm install`, lalu `npm run dev`.

Jangan gunakan `service_role` key di aplikasi frontend. Kebijakan RLS membatasi tabel ke baca/tambah saja; bucket foto publik hanya mengizinkan baca dan upload nama file UUID dengan tipe dan ukuran yang dibatasi.

Komentar dapat dibaca dan ditambahkan siapa pun karena form ini tidak memakai login. Untuk mengurangi spam sebelum situs dipublikasikan luas, pertimbangkan menambahkan CAPTCHA atau moderasi.

## Deploy ke Vercel

Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` pada **Project Settings → Environment Variables** untuk environment yang digunakan, lalu redeploy. Nilai URL dan anon/publishable key memang dikirim ke browser; keamanan data bergantung pada RLS dan policy Storage di `schema.sql`.
