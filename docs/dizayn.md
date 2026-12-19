# Dizayn va matn qoidalari

## G'oya

Mahsulotning butun ma'nosi bitta shaklda: **chiziq va uning ustidagi nuqta**. Chiziq eng past narx, nuqta sizning narxingiz. Nuqta chiziq ustida bo'lsa foyda, ostida bo'lsa zarar. Belgi, holat belgilari, bo'sh ekran chizmasi va narx chizig'i shu shakldan chiqadi.

## Ranglar

Asos rangsiz: siyoh va qog'oz. Rang faqat uch holatda: joyida, foyda kam, zarar. Hamma matn WCAG AA kontrastida, yorug' va qorong'i ko'rinishda avtomatik tekshiriladi. Qiymatlar [globals.css](../app/globals.css) boshida.

## Shrift

Onest. O'zbek lotinidagi ʻ belgisi va kirill harflari bitta shriftda bor, raqamlari bir xil kenglikda: narx o'zgarganda ekran sakramaydi. Katta raqamlarda harf oralig'i qisqaradi.

## Harakat

- Faqat `transform` va `opacity`.
- Bosish sezgisi barmoq tekkan zahoti.
- Narx chizig'i barmoqqa yopishib yuradi, eng past va tavsiya narx yonida yengil tortiladi. Klaviaturada tortilish yo'q, qadam doim 1 000 so'm.
- "Harakatni kamaytirish" yoqilgan bo'lsa, harakat o'chadi.

## Qulaylik

Bosiladigan joylar kamida 44 px. Hamma amal klaviatura bilan ishlaydi. Chiziqlar oddiy `input range`, ekran o'quvchi narx va foydani gap qilib aytadi. Brauzer testlari har sahifani ikki o'lchamda axe bilan tekshiradi.

## Ro'yxat va tahlil

- Qatorda bitta asosiy raqam: bittasidan qancha qoladi. Joyida bo'lgan tovarda ortiqcha izoh yo'q.
- Uzum odatiy holat, nomi takrorlanmaydi. Boshqa market qatorda aytiladi.
- Ustun uzunligi pulga teng: qaysi tovar ko'p keltirishi o'qimasdan ko'rinadi. Rangi holatga mos: yashil qoladi, qizil ketadi.
- Yig'iladigan bo'lim yopiq turganda ham o'ng tomonda qisqa javobini ko'rsatadi.

## Matn

1. Bir gap, bir fikr.
2. Sotuvchi ishlatadigan so'z: "sizga qoladi", "qanchaga oldingiz". Kasbiy atama yo'q.
3. Avval natija, sababi keyin.
4. Undov belgisi, uzun tire, bezak belgisi va maqtov so'zi yo'q.
5. Raqamning yonida manbasi yoki "taxmin" yozuvi.
6. Xatoda nima bo'lgani va endi nima qilish kerakligi aytiladi.
7. Namuna ma'lumot doim belgilangan, haqiqiysi bilan aralashmaydi.

Belgi va maqtov so'zlari taqiqi, atamalar ro'yxati va gap uzunligi testda tekshiriladi ([copy.test.ts](../tests/i18n/copy.test.ts)).
