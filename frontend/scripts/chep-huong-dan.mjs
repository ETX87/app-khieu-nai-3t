// Sau vite build: chep huong dan su dung (huong-dan/*.html, *.pdf, anh/) vao dist/huong-dan de app phuc vu tai /huong-dan/.
// Khong chep cong-cu/ + noi_dung/ (nguon dung tai lieu).
import { cpSync, readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const nguon = fileURLToPath(new URL("../../huong-dan/", import.meta.url)), dich = fileURLToPath(new URL("../dist/huong-dan/", import.meta.url));
mkdirSync(dich, { recursive: true });
const tep = readdirSync(nguon).filter((f) => /\.(html|pdf)$/.test(f));
for (const f of [...tep, "anh"]) cpSync(nguon + f, dich + f, { recursive: true });
console.log(`huong-dan: ${tep.length} tep + anh -> dist/huong-dan`);
