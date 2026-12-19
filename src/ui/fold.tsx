import type { ReactNode } from "react";

/** Yig'iladigan qator: yopiq turganda ham eng kerakli javob o'ng tomonda ko'rinadi. */
export const Fold = ({ title, value, tone = "", open, id, children }: { title: string; value?: ReactNode; tone?: string; open?: boolean; id?: string; children: ReactNode }) => (
  <details id={id} open={open}>
    <summary><h2>{title}</h2>{value && <span className={`value ${tone}`}>{value}</span>}</summary>
    <div className="body">{children}</div>
  </details>
);
