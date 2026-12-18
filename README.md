# NEXORA

Koʻp restoranli (multi-tenant) restoran SaaS platformasi. *One Platform. Every Restaurant.*

## Ishga tushirish

```bash
npm install
npm run dev
```

Tekshirish: `npm run build` (tsc + vite build).

## Muhit oʻzgaruvchilari

`.env.example` faylini `.env` ga nusxalang.

- `VITE_DATA_MODE` — `demo` (standart). `supabase` hozircha sozlanmagan (6-bosqich).
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — faqat anon kalit; service role kalitini hech qachon frontendga qoʻymang.

## Demo rejim

Maʼlumotlar brauzerda (`localStorage`: `nexora-demo-db`) saqlanadi va deterministik seed asosida yaratiladi. Kirish parolsiz: `/login` sahifasida rolni tanlang. Bu faqat demo sessiya; haqiqiy autentifikatsiya va server tomondagi tekshiruvlar 6-bosqichda ulanadi. Til: dastlab oʻzbekcha, keyinchalik sozlamalardan ruscha.

## Bosqichlar

1. NEXORA dizayni va Super Admin — **1A (asos) tayyor**, 1B (sahifalar) kutilmoqda
2. Administrator yaratish va boshqarish
3. Restoran Dashboard va branding
4. Buyurtmalar va oshxona
5. Mijozlar sayti
6. Supabase va xavfsizlik
7. Test va yakunlash
