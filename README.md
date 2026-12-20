<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brend/logo-qorongi-fon.svg">
    <img src="public/brend/logo.svg" alt="Narxla" height="48">
  </picture>
</p>

Narxla marketda sotadigan odamga bitta savolda yordam beradi: **shu tovarga qancha narx qo'yay?**

U tovaringizga o'xshashlarini boshqa do'konlardan topadi, narxini solishtiradi va aniq bitta narxni sababi bilan aytadi. Narxni sotuvchi o'zi qo'yadi, Narxla do'konga hech narsa yozmaydi.

**Sayt:** [narxla.e-investment.uz](https://narxla.e-investment.uz) · **Bot:** [@uznarxlabot](https://t.me/uznarxlabot) · **Server kodi:** [Narxla-api](https://github.com/Muhammadxon2oo7/Narxla-api)

Ro'yxatdan o'tmasdan ko'rish uchun: [namuna do'kon](https://narxla.e-investment.uz/namuna).

![Bosh sahifa: tovar nomi yoziladi va bozordagi narxi chiqadi](docs/rasm/bosh-sahifa.png)

## Muammo

Bitta tovarni marketda o'nlab odam sotadi. Xaridor ularning narxini yonma-yon ko'radi. Sotuvchi buni ko'rmaydi va narxni taxmin qilib qo'yadi:

- qimmat qo'ysa, xaridor boshqasidan oladi;
- juda arzon qo'ysa, har sotuvdan zarar qiladi va buni oy oxirida biladi;
- raqobatchi narxini tushirsa, buni sotuv kamayganda sezadi.

Raqobatchilarni qo'lda tekshirib turish mumkin, lekin yuzta tovar uchun har kuni yuzlab sahifa ochish kerak.

## Narxla nimaga javob beradi

| Sotuvchining savoli | Narxla ko'rsatadigani |
| --- | --- |
| Bu tovar bozorda qancha turadi? | O'xshash tovarlar ro'yxati: do'koni, narxi, o'qilgan vaqti va havolasi |
| Nega undan ko'proq olishyapti? | Ikki tovar yonma-yon: narx, buyurtma soni, reyting, sharh, rasm |
| Men qancha qo'yay? | Bitta narx va u qanday chiqqani |
| Shu narxda zarar qilmaymanmi? | Komissiya, yetkazish, soliq va tannarx ayirilgandan keyin qoladigan pul |
| Raqobatchi narxini o'zgartirsa-chi? | Telegram'ga xabar |

Tovar sahifasida hammasi birga turadi. Bu misolda quloqchin raqobatchilardan arzon sotilyapti, lekin har sotuvda zarar keltiryapti. Narxla 501 500 so'mdan past qo'ymaslikni aytadi:

![Tovar sahifasi: hozirgi narx, eng arzon raqobatchi, zarar va tavsiya](docs/rasm/tovar.png)

## Narx qanday chiqadi

Misol: sotuvchi ko'ylakni 50 000 so'mga olgan. Bozorda unga o'xshash beshta ko'ylak bor: 80 000, 90 000, 100 000, 110 000 va 120 000 so'm.

1. **O'rtadagi narx olinadi: 100 000.** Oddiy o'rtacha emas, tartib bo'yicha o'rtadagisi. Bitta juda qimmat tovar natijani buzmaydi.
2. **Reyting farqi qo'shiladi.** Bozorda 0,1 ball baland tovar o'rtacha 3% qimmat sotilishini o'lchadik. Sotuvchida 4,7, qolganlarda 4,6 bo'lsa, narx 103 300 bo'ladi.
3. **Zarar chegarasi tekshiriladi: 82 300.** Shundan past narxda sotuvchi zarar qiladi, tavsiya undan tushmaydi.

O'xshash tovar to'rttadan kam topilsa, Narxla narx aytmaydi. Raqobatchi birdan 40% arzonlashsa, ergashishdan oldin sotuvchidan so'raydi. To'liq formula: [docs/hisob.md](docs/hisob.md).

## Narxlar qayerdan olinadi

| Manba | Nima olinadi |
| --- | --- |
| Uzum Market, Olcha, Asaxiy, MediaPark, Alif Shop va boshqa ochiq do'konlar | Narx, bor-yo'qligi; Uzumda buyurtma soni va reyting ham |
| Sotuvchining Uzum kaliti | Uning o'z tovarlari, narxi, qoldig'i va sotuvi |
| Excel, CSV yoki qo'lda | Boshqa marketda sotadigan odamning tovarlari |
| Uzum tariflari, Soliq kodeksi | 5 186 turkum komissiyasi, yetkazish haqi, soliq |
| Markaziy bank, Statistika qo'mitasi | Valyuta kursi, narxlar o'zgarishi |

Faqat hammaga ochiq sahifalar o'qiladi. `robots.txt` qoidasiga amal qilinadi, so'rovlar orasi kamida 3 soniya, bitta sahifa kuniga bir martadan ko'p so'ralmaydi. So'rovni rad etgan sayt aylanib o'tilmaydi: OLX va Wildberries shuning uchun yo'q. Qaysi do'kon hozir o'qilayotgani [saytda](https://narxla.e-investment.uz/manbalar) ko'rinib turadi.

## Nimaga ishonsa bo'ladi

| | |
| --- | --- |
| **Fakt** | Raqobatchi narxi, reytingi va buyurtma soni. Har birining havolasi bor, bosib tekshiriladi |
| **Hisob** | Tavsiya narx va foyda. Nimadan chiqqani ekranda ochiladi |
| **Taxmin** | Reklama 5% va qaytish 5%. Sotuvchi o'zinikini yozmaguncha shunday, yonida "taxmin" deb turadi |
| **Ko'rsatilmaydi** | Raqobatchining aniq oylik sotuvi va xarajati: ochiq ma'lumot yo'q |

O'xshash tovarni topish qoidasini u oldin ko'rmagan 200 ta juftlikda tekshirdik, 190 tasi to'g'ri chiqdi (95%). Juftliklarni o'zimiz baholaganmiz, mustaqil tekshiruv hali bo'lmagan.

Sun'iy intellekt faqat tushunarsiz yozilgan tovar nomini aniqlashga yordam beradi. Narxni u aytmaydi.

## Tuzilishi

```mermaid
flowchart LR
  A([Sotuvchi]) --> B[Sayt<br/>Next.js, Vercel]
  A --> C[Telegram bot]
  B --> D[Server<br/>hisob va baza]
  C --> D
  E[Yig'uvchi] --> F[(Bozor narxlari)]
  F --> D
  G[Ochiq do'kon sahifalari] --> E
  H[Uzum sotuvchi API] -->|faqat o'qish| D
```

| Repo | Vazifasi |
| --- | --- |
| **Narx** (shu yer) | Sahifalar, brauzer kengaytmasi va ular uchun testlar. Server kodi ham shu yerda, shuning uchun bitta buyruq bilan to'liq ishlaydi |
| **[Narxla-api](https://github.com/Muhammadxon2oo7/Narxla-api)** | Faqat server: narx yig'ish, hisob, baza va bot |

| Papka | Ichida |
| --- | --- |
| `app` | Sahifalar va API manzillari |
| `src/ui` | Ekran qismlari |
| `src/i18n` | Matnlar: o'zbekcha lotin, o'zbekcha kirill, ruscha |
| `src/core` | Hisob. Bazaga ham, tarmoqqa ham bog'liq emas |
| `src/server` | Sahifalarga ma'lumot, kirish, kalitlarni shifrlash |
| `src/collect` | Ochiq do'konlardan narx yig'ish |
| `src/uzum` | Uzum bilan faqat o'qish uchun gaplashadigan qism |
| `src/bot` | Telegram bot |
| `kengaytma` | Brauzer kengaytmasi |

Ishlatilgani: Next.js 16, React 19, TypeScript, SQLite, grammY.

## Kompyuterda ishga tushirish

Node.js 22.13 yoki yangiroq kerak.

```bash
git clone https://github.com/Muhammadxon2oo7/Narx.git
cd Narx
npm ci && npm run build && npm start
```

http://localhost:3000 ochiladi. Hisoblash va namuna do'kon hech qanday kalitsiz ishlaydi. Bot, do'kon ulash va serverga o'rnatish: [docs/ishga-tushirish.md](docs/ishga-tushirish.md).

## Testlar

```bash
npm run check                    # tiplar, birlik testlari, build
npx playwright install chromium  # bir marta
npm run e2e                      # brauzer testlari
```

700 dan ortiq birlik testi va 140 ta brauzer testi bor. Ular hisobni alohida dasturda olingan natija bilan solishtiradi, telefon va kompyuterda sahifalarni ochib ko'radi va Uzumga yozadigan so'rov chiqmasligini tekshiradi.

## Hozircha nima yo'q

- Uzum, Olcha, Asaxiy va MediaPark xorijdagi serverga javob bermaydi. Ularni bizning kompyuter o'qib, serverga uzatadi. Doimiy yechim: O'zbekistondagi server.
- Kiyim va kosmetikada "aynan shu tovar" ekanini nomidan bilib bo'lmaydi, shuning uchun ular "o'xshash" deb ko'rsatiladi.
- Pullik paketlar [sahifada](https://narxla.e-investment.uz/tariflar) yozilgan, lekin to'lov hali ulanmagan. Hozir hamma imkoniyat bepul.
- Tovarni bir nechta marketga birdan joylash yo'q, u keyingi reja.

To'liq ro'yxat va huquqiy savollar: [docs/cheklovlar.md](docs/cheklovlar.md).

## Hujjatlar

| Hujjat | Nima haqida |
| --- | --- |
| [Hisob](docs/hisob.md) | Formula, yaxlitlash va misollar |
| [Manbalar](docs/manbalar.md) | Narx qayerdan va qanday qoida bilan olinadi |
| [Tahlil](docs/tahlil.md) | Tahlil savollari nimadan hisoblanadi |
| [Qarorlar](docs/qarorlar.md) | Nega shunday qurilgan, yana qanday yo'l bor edi |
| [Xavfsizlik](docs/xavfsizlik.md) | Uzum kaliti qanday himoyalanadi |
| [Dizayn](docs/dizayn.md) | Rang, shakl va matn qoidalari |

Ochiq ma'lumot: valyuta kursi [cbu.uz](https://cbu.uz), bozor narxlari [siat.stat.uz](https://siat.stat.uz) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), kerakli ko'rsatkichlar tanlab olingan va 12 oylik o'zgarish hisoblangan.
