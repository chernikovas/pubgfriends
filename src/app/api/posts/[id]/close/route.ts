import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";
import { Prisma } from "@/generated/prisma/client";

function mapClosePostError(error: unknown): string {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return "База данных недоступна. Проверь DATABASE_URL и доступ к PostgreSQL.";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2021"
  ) {
    return "Таблица заявок не найдена. Примени миграции Prisma и повтори попытку.";
  }

  return "Не удалось закрыть заявку. Попробуй позже.";
}

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    const currentName = resolveSessionUserName(session?.user);
    if (!currentName) {
      return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
    }

    const { id } = await params;
    const postId = Number(id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      return NextResponse.json({ error: "Заявка не найдена." }, { status: 404 });
    }
    if (post.nickname !== currentName) {
      return NextResponse.json({ error: "Нет доступа." }, { status: 403 });
    }

    const updated = await prisma.post.update({
      where: { id: postId },
      data: { isActive: false },
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    return NextResponse.json({ error: mapClosePostError(error) }, { status: 500 });
  }
}
