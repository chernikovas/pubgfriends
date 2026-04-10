import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";

async function ensureAccess(responseId: number, currentName: string) {
  const response = await prisma.response.findUnique({
    where: { id: responseId },
    include: { post: true },
  });
  if (!response) return { error: "Отклик не найден.", status: 404 as const };
  const canAccess =
    response.responderName === currentName || response.post.nickname === currentName;
  if (!canAccess) return { error: "Нет доступа.", status: 403 as const };
  return { response };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  const currentName = resolveSessionUserName(session?.user);
  if (!currentName) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const { id } = await params;
  const responseId = Number(id);
  const access = await ensureAccess(responseId, currentName);
  if ("error" in access) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const items = await prisma.chatMessage.findMany({
    where: { responseId },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ items });
}

export async function POST(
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
  const access = await ensureAccess(responseId, currentName);
  if ("error" in access) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const body = await request.json();
  const text = String(body.text ?? "").trim();
  if (!text) {
    return NextResponse.json({ error: "Пустое сообщение." }, { status: 400 });
  }

  const item = await prisma.chatMessage.create({
    data: {
      responseId,
      authorName: currentName,
      text,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
