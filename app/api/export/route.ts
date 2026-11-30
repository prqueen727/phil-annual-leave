import ExcelJS from "exceljs";
import { db, EMP_SELECT } from "@/lib/db";
import { accruedLeave, todayKST } from "@/lib/leave";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("asOf");
  const asOf = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : todayKST();
  const resigned = sp.get("resigned") === "1";
  const p = await db();
  const { rows } = await p.query(
    `${EMP_SELECT} WHERE e.resigned_on IS ${resigned ? "NOT NULL" : "NULL"} ORDER BY (SELECT MIN(id) FROM employees x WHERE x.dept = e.dept), e.id`);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(resigned ? "퇴사자 연차 현황" : "잔여연차 현황");
  const heads = ["이름", "직함", "입사일자", ...(resigned ? ["퇴사일자"] : []), "발생연차", "사용연차", "잔여연차"];
  const last = 1 + heads.length; // 마지막 열 번호 (B열부터 시작)
  const L = (c: number) => String.fromCharCode(64 + c);
  ws.columns = [{ width: 3 }, { width: 14 }, { width: 12 }, { width: 13 }, ...(resigned ? [{ width: 13 }] : []), { width: 11 }, { width: 11 }, { width: 11 }];
  const thin = { style: "thin" as const, color: { argb: "FFBBBBBB" } };
  const border = { top: thin, bottom: thin, left: thin, right: thin };
  ws.getCell("B1").value = resigned ? `필한방병원 퇴사자 연차 현황 (퇴사일 기준 정산)` : `필한방병원 연차 현황 (기준일 ${asOf})`;
  ws.getCell("B1").font = { bold: true, size: 13 };
  let r = 3;
  let dept: string | null = null;
  for (const e of rows) {
    if (e.dept !== dept) {
      dept = e.dept;
      if (r > 3) r++;
      ws.mergeCells(r, 2, r, last);
      const t = ws.getCell(r, 2);
      t.value = dept; t.font = { bold: true, color: { argb: "FFFFFFFF" } };
      t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF7B2D8E" } };
      r++;
      heads.forEach((h, i) => {
        const c = ws.getCell(r, 2 + i); c.value = h; c.font = { bold: true }; c.border = border;
        c.alignment = { horizontal: "center" }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3E8F6" } };
      });
      r++;
    }
    const used = Number(e.carry_used) + Number(e.log_used);
    const acc = accruedLeave(e.hire_date, resigned ? e.resigned_on : asOf); // 퇴사자는 퇴사일까지만 발생
    const d = (s: string) => new Date(s + "T00:00:00Z");
    const vals = [e.name, e.title, d(e.hire_date), ...(resigned ? [d(e.resigned_on)] : []), acc, used];
    const nDates = resigned ? 2 : 1;
    vals.forEach((v, i) => {
      const c = ws.getCell(r, 2 + i); c.value = v as ExcelJS.CellValue; c.border = border;
      if (i >= 2 && i < 2 + nDates) { c.numFmt = "yyyy-mm-dd"; }
      if (i >= 2 + nDates) c.alignment = { horizontal: "right" };
    });
    const rem = ws.getCell(r, last);
    rem.value = { formula: `${L(last - 2)}${r}-${L(last - 1)}${r}`, result: acc - used };
    rem.border = border; rem.numFmt = "0.##;[Red]-0.##"; rem.font = { bold: true };
    r++;
  }
  const buf = await wb.xlsx.writeBuffer();
  const fname = encodeURIComponent(resigned ? `퇴사자 연차 현황_${todayKST()}.xlsx` : `부서별 잔여연차 현황_${asOf}.xlsx`);
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${fname}`,
    },
  });
}
