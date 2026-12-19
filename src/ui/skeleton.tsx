/** Kutish ekrani haqiqiy ro'yxat va kartaning o'lchamida: kelganda hech narsa sakramaydi. */
const Bone = ({ w, h = 16 }: { w: string | number; h?: number }) => <span className="bone" style={{ width: w, height: h, maxWidth: "100%" }} />;
export const ListSkeleton = ({ label }: { label: string }) => (
  <div className="wrap stack" style={{ gap: 24 }} role="status" aria-label={label}>
    <div className="stack tight"><Bone w={220} h={38} /><Bone w={180} /><Bone w={280} h={56} /></div>
    <div className="row"><Bone w={110} h={44} /><Bone w={96} h={44} /><Bone w={130} h={44} /></div>
    <div className="items">{Array.from({ length: 6 }, (_, i) => <div className="item" key={i} style={{ minHeight: 98 }}><Bone w={`${70 - i * 5}%`} h={20} /><Bone w={92} h={20} /><Bone w="46%" /></div>)}</div>
  </div>
);
export const ProductSkeleton = ({ label }: { label: string }) => (
  <div className="wrap stack" style={{ gap: 20 }} role="status" aria-label={label}>
    <Bone w={70} h={44} /><Bone w="62%" h={40} />
    <div className="duo"><div className="sheet stack"><Bone w={120} /><Bone w={240} h={56} /><Bone w="90%" /><Bone w="70%" /></div><div className="sheet stack"><Bone w={160} h={24} /><Bone w="100%" h={54} /><Bone w="100%" h={150} /></div></div>
  </div>
);
