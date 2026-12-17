# Rejala — Kanban doskasi

Vazifalarni **Kanban** usulida boshqarish uchun oddiy veb-ilova. "Loyihalarni boshqarish" fanidan mustaqil ta'lim ishi.

**Demo:** https://hayotme1.github.io/rejala/

## Imkoniyatlar
- 4 ta ustun: Rejada → Jarayonda → Tekshiruvda → Bajarildi
- Kartochkani sichqoncha bilan sudrab o'tkazish (drag & drop) yoki ← → tugmalari
- **WIP limiti**: "Jarayonda" (3) va "Tekshiruvda" (2) ustunlarida limit oshsa ogohlantirish
- Muhimlik (yuqori / o'rta / past), story point, ijrochi, muddat
- Muddati o'tgan vazifalar qizil rangda belgilanadi
- Story point bo'yicha umumiy progress
- Qidiruv va muhimlik bo'yicha filtr
- Ma'lumotlar brauzerda (localStorage) saqlanadi, JSON faylga eksport va import
- Telefon uchun moslashgan, tungi rejim avtomatik

## Ishga tushirish
O'rnatish shart emas: `index.html` faylini brauzerda oching.

Yoki kichik server bilan:

```bash
python -m http.server 8000
```

So'ng http://localhost:8000 ni oching.

## Texnologiyalar
HTML5, CSS3 (Grid, Flexbox, CSS o'zgaruvchilari), JavaScript (ES2020), HTML Drag and Drop API, localStorage. Kutubxona va framework ishlatilmagan.

## Fayllar
| Fayl | Vazifasi |
|---|---|
| `index.html` | Sahifa tuzilishi va vazifa oynasi |
| `style.css` | Dizayn, mobil va tungi rejim |
| `app.js` | Doska mantig'i: chizish, ko'chirish, saqlash, filtr |
| `docs/` | Mustaqil ta'lim hisoboti (Word) |
