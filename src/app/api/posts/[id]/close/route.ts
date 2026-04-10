import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
}
