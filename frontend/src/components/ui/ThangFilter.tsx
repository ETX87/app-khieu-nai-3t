// Bo chon "thang" dung chung cho Trang chu + Bao cao: mac dinh rong ("") = thang hien tai (server
// tu tinh), chon 1 thang cu the qua <input type="month"> se gioi han so lieu chi con ca da dong/huy
// trong thang do (xem backend/src/lib/thangFilter.ts) - tranh phai quet toan bo lich su khieu nai.
// v1.090 giao dien Apple: nut "Thang hien tai" = nhom .seg, o thang = .inp.
interface ThangFilterProps {
  value: string;
  onChange: (v: string) => void;
}

export function ThangFilter({ value, onChange }: ThangFilterProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="seg">
        <button type="button" className={value === "" ? "on" : ""} onClick={() => onChange("")}>
          Tháng hiện tại
        </button>
      </div>
      <input type="month" value={value} onChange={(e) => onChange(e.target.value)} className="inp inp-sm" style={{ width: 150 }} />
    </div>
  );
}
