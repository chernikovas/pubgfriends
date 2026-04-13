import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";
import { Prisma } from "@/generated/prisma/client";

function mapResponseCreateError(error: unknown): string {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return "База данных недоступна. Проверь DATABASE_URL и доступ к PostgreSQL.";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2021"
  ) {
    return "Таблица откликов не найдена. Примени миграции Prisma и повтори попытку.";
  }

  return "Не удалось отправить отклик. Попробуй позже.";
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const currentName = resolveSessionUserName(session?.user);
  if (!currentName) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  if (type === "incoming") {
    const items = await prisma.response.findMany({
      where: { post: { nickname: currentName } },
      include: { post: true, chatMessages: { take: 1, orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  }

  const items = await prisma.response.findMany({
    where: { responderName: currentName },
    include: { post: true, chatMessages: { take: 1, orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const currentName = resolveSessionUserName(session?.user);
  if (!currentName) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const postId = Number(body.postId);
    const message = String(body.message ?? "").trim();
    if (!postId) {
      return NextResponse.json({ error: "Неверный postId." }, { status: 400 });
    }

    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      return NextResponse.json({ error: "Заявка не найдена." }, { status: 404 });
    }
    if (!post.isActive) {
      return NextResponse.json({ error: "Заявка уже закрыта." }, { status: 400 });
    }
    if (post.nickname === currentName) {
      return NextResponse.json(
        { error: "Нельзя откликнуться на свою заявку." },
        { status: 400 },
      );
    }

    const created = await prisma.response.create({
      data: {
        postId,
        responderName: currentName,
        message: message || null,
      },
      include: { post: true, chatMessages: { take: 1, orderBy: { createdAt: "desc" } } },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Вы уже откликнулись на эту заявку." },
        { status: 409 },
      );
    }

    return NextResponse.json({ error: mapResponseCreateError(error) }, { status: 500 });
  }
}
