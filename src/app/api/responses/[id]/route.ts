import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";
import { Prisma } from "@/generated/prisma/client";

function mapResponseUpdateError(error: unknown): string {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return "База данных недоступна. Проверь DATABASE_URL и доступ к PostgreSQL.";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2021"
  ) {
    return "Таблица откликов не найдена. Примени миграции Prisma и повтори попытку.";
  }

  return "Не удалось обновить отклик. Попробуй позже.";
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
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
  } catch (error) {
    return NextResponse.json({ error: mapResponseUpdateError(error) }, { status: 500 });
  }
}
