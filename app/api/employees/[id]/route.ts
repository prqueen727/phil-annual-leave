import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const b = await req.json();
  const p = await db();
  await p.query(
    `UPDATE employees SET dept=COALESCE($2,dept), title=COALESCE($3,title), name=COALESCE($4,name),
       hire_date=COALESCE($5,hire_date), carry_used=COALESCE($6,carry_used) WHERE id=$1`,
    [params.id, b.dept?.trim() || null, b.title ?? null, b.name?.trim() || null, b.hire_date || null, b.carry_used ?? null]
  );
  // 퇴사 처리(resigned_on: 'YYYY-MM-DD') / 복직(resigned_on: null)
  if ("resigned_on" in b) {
    if (b.resigned_on !== null && !/^\d{4}-\d{2}-\d{2}$/.test(b.resigned_on)) return NextResponse.json({ error: "퇴사일을 확인해주세요." }, { status: 400 });
    await p.query(`UPDATE employees SET resigned_on=$2 WHERE id=$1`, [params.id, b.resigned_on]);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const p = await db();
  await p.query(`DELETE FROM employees WHERE id=$1`, [params.id]);
  return NextResponse.json({ ok: true });
}
