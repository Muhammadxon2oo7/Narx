import { num } from "@/i18n/format";

const ROLL = Array.from({ length: 10 }, (_, i) => <span key={i}>{i}</span>);
/**
 * Raqam o'zgarganda ustunlar joyiga siljiydi. Har raqam bir xil kenglikda, shuning uchun qator sakramaydi.
 * Ekran o'quvchi va nusxalash uchun oddiy matn yonida turadi.
 */
export function Digits({ n }: { n: number }) {
  const text = num(n);
  return (
    <>
      <span className="vh">{text}</span>
      <span className="digits" aria-hidden="true">
        {[...text].map((c, i) => {
          const key = text.length - i;
          return /\d/.test(c) ? <span className="digit" key={key}><i style={{ transform: `translateY(-${Number(c) * 10}%)` }}>{ROLL}</i></span> : <span key={`b${key}`}>{c}</span>;
        })}
      </span>
    </>
  );
}
