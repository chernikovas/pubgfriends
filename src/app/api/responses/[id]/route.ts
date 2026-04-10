import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  const currentName = resolveSessionUserName(session?.user);
  if (!currentName) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const { id } = await params;
  const responseId = Number(id);
  const body = await request.json();
  const status = String(body.status ?? "");

  if (!["accepted", "rejected", "pending"].includes(status)) {
    return NextResponse.json({ error: "Неверный статус." }, { status: 400 });
  }

  const existing = await prisma.response.findUnique({
    where: { id: responseId },
    include: { post: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Отклик не найден." }, { status: 404 });
  }
  if (existing.post.nickname !== currentName) {
    return NextResponse.json({ error: "Нет доступа." }, { status: 403 });
  }

  const updated = await prisma.response.update({
    where: { id: responseId },
    data: { status },
    include: { post: true },
  });

  return NextResponse.json({ item: updated });
}
