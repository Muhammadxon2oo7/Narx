# Narxla

Marketda sotadigan odam uchun bitta savolga javob: **bozorga qarab, shu tovarga qancha narx qo'yay?**

Sotuvchi raqobatchilarini ko'rsatadi. Narxla ularning narxini yozib boradi, solishtiradi va aniq bitta narxni tavsiya qiladi. Raqobatchi arzonlashtirsa, Telegramda xabar beradi.

Foyda hisobi yordamchi qism: komissiya, yetkazish, soliq va boshqa xarajatlarni ayirib, tavsiya narx zararga tushmasligini tekshiradi.

Uzum do'koni kalit bilan ulanadi. Wildberries, Ozon yoki boshqa joydagi tovarlar Excel yoki CSV jadvaldan qo'shiladi. Hammasi bitta ro'yxatda va bitta tahlilda turadi.

Narxla do'kondagi narxni o'zgartirmaydi. Uzum bilan faqat o'qish uchun gaplashadi, yozadigan kod yo'q.

| | Manzil |
| --- | --- |
| Sayt (shu repo) | [narxla.e-investment.uz](https://narxla.e-investment.uz) |
| **Server (backend)** | **[github.com/Muhammadxon2oo7/Narxla-api](https://github.com/Muhammadxon2oo7/Narxla-api)**: baza, narx yig'ish, hisob, Telegram bot |
| Telegram bot | [@uznarxlabot](https://t.me/uznarxlabot) |

Sahifalarni Vercel chizadi va ma'lumotni serverdan oladi. Kalitlar va baza faqat serverda turadi.

## Ishga tushirish

Node.js 22.13 yoki yangiroq kerak.

```bash
npm ci && npm run build && npm start
```

http://localhost:3000 ochiladi. Kalit ham, token ham shart emas: hisob va namuna do'kon darrov ishlaydi.

Bot, do'kon ulash va server sozlamasi: [docs/ishga-tushirish.md](docs/ishga-tushirish.md).

## Nimalar bor

| Qism | Nima qiladi |
| --- | --- |
| Hisob | Eng past narx, tavsiya narx, xarajatlar ro'yxati, "qanchaga olsam bo'ladi" teskari hisobi |
| Narx chizig'i | Narxni surasiz, foyda yoki zarar shu zahoti o'zgaradi |
| Chegirma va aksiya | Foyda qoladimi, avvalgi foydani olish uchun necha barobar ko'p sotish kerak |
| Do'konim | Tepada bugun nima qilish kerakligi, pastda tovarlar: bittasidan qancha qoladi. Turlari bitta qatorga yig'iladi |
| Boshqa marketlar | Jadval ustunlari o'zi topiladi, komissiya va yetkazish haqini egasi yozadi |
| Tannarxlar | Yozilmaganlari bitta ekranda: Enter saqlaydi va keyingisiga o'tadi |
| Siz va raqobatchi | Ikki tovar rasmi bilan yonma-yon: narx, buyurtma soni, sharh, reyting, rasm va turlar. Boshqasi bitta bosishda tanlanadi |
| Raqobatchilar va tavsiya | Raqobatchi narxini yozib boradi, uch qoida bo'yicha tavsiya beradi, hech qachon eng past narxdan tushmaydi |
| Sotuvga nima ta'sir qilyapti | Har tovar bozordagi o'xshashlari bilan solishtiriladi, do'kon ulanmagan va qo'lda yozilgan bo'lsa ham: buyurtma soni, narx, reyting, rasm, sharh, turlar va qoldiq |
| Tahlil | 14 ta savolga javob: sotuvga nima xalaqit beryapti, bozordagi o'rin, xaridor kimdan olayotgani, raqobatchi o'zgarishi, aksiya, xarid chegarasi, chetdan olib kelish, qoldiq, foyda va boshqalar. Saralash, solishtirish, Excel, CSV, saqlangan ko'rinish |
| Tavsiya narx nimadan | O'xshash tovarlar narxining o'rtasi olinadi va o'lchangan omil, reyting qo'shiladi. Qaysi do'kondagi qaysi tovarlardan chiqqani narxi, sanasi va havolasi bilan ochiladi |
| Nomni aniqlash | "ayfon 15 pro 256" kabi nomni aniq modelga keltiradi (ixtiyoriy, Groq kaliti bilan) |
| Tezkor qidiruv | Ctrl+K bilan bo'lim, tovar yoki savolga nomi orqali o'tish, kirill va lotin yozuvida |
| Savdo natijasi | 30 kunda qancha qoladi, pul qayerga ketadi, narx o'zgarishining natijasi |
| Brauzer kengaytmasi | O'zingiz ochgan raqobatchi sahifasidagi narxni yozib qo'yadi, Uzumda ham, boshqa do'konda ham |
| Raqobatchilar jadvali | Ko'p raqobatchi narxi bitta faylda yuklanadi |
| Do'konlarda shu tovar | Ochiq do'konlardan topilgan narx, har biri havolasi va o'qilgan vaqti bilan |
| Manbalar | Har manbaning holati, huquqiy asosi va yangiligi bitta sahifada |
| Bozorda narxlar | Shu turdagi tovar bir yilda qancha o'zgargani, rasmiy ochiq statistikadan |
| Eski narx tekshiruvi | Chizilgan narxni chegirmadan oldingi 30 kunlik eng past narx bilan solishtiradi |
| Telegram bot | Xuddi shu hisob suhbatda, raqobatchi havolasini qabul qiladi, tavsiya va xavf haqida yozadi |
| Tariflar | To'rt paket va ularning farqi. Hozir hamma imkoniyat bepul, to'lov olinmaydi |

Uch xil yozuvda: o'zbekcha lotin, o'zbekcha kirill, rus tili.

## Keyingi reja

Tovarni bir marta yuklab, Uzum, OLX, Birbir va boshqa marketlarga joylash hamda har birida qanday sotilayotganini solishtirish. Bu qism hali yozilmagan. Hozirgi dastur do'konlarga hech narsa yozmaydi.

## Ochiq ma'lumot

Valyuta kursi: O'zbekiston Markaziy banki, [cbu.uz](https://cbu.uz). Bozor narxlari: O'zbekiston Statistika qo'mitasi, [siat.stat.uz](https://siat.stat.uz), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kerakli ko'rsatkichlar tanlab olingan va 12 oylik o'zgarish hisoblangan.

## Tekshirish

```bash
npm run check                    # tiplar, birlik testlari, build
npx playwright install chromium  # bir marta
npm run e2e                      # brauzer testlari, avval build kerak
```

## Hujjatlar

- [Hisob qanday ishlaydi](docs/hisob.md): formula, yaxlitlash, manbalar
- [Tahlil](docs/tahlil.md): savollar, ular nimadan hisoblanadi, yangisini qo'shish
- [Narxlar qayerdan olinadi](docs/manbalar.md): raqobatchi, o'z narxi, ochiq davlat ma'lumoti
- [Tuzilish va qarorlar](docs/qarorlar.md): sxema, nega shunday, qanday muqobillar bor edi
- [Xavfsizlik](docs/xavfsizlik.md): nimadan himoyalanamiz va qanday
- [Cheklovlar](docs/cheklovlar.md): nimani bilmaymiz, huquqiy ochiq savollar
- [Dizayn va matn qoidalari](docs/dizayn.md)
- [Ishga tushirish](docs/ishga-tushirish.md): bot, Uzum kaliti, server
