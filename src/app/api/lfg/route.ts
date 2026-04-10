import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type PlayerTag = "подпивасник" | "среднячек" | "про";

const seedPosts = [
  {
    nickname: "Dryli",
    region: "RU",
    mode: "SQUAD",
    perspective: "TPP",
    playstyle: "спокойный",
    tags: ["подпивасник", "среднячек"] as PlayerTag[],
    kd: 1.8,
    micRequired: true,
    note: "Ищу спокойную команду на вечер, играем с тактикой.",
  },
  {
    nickname: "NeoStorm",
    region: "EU",
    mode: "DUO",
    perspective: "FPP",
    playstyle: "агрессивный",
    tags: ["про", "среднячек"] as PlayerTag[],
    kd: 2.4,
    micRequired: true,
    note: "Пуш-стиль, нужны быстрые коллы.",
  },
  {
    nickname: "SilentBot",
    region: "NA",
    mode: "SQUAD",
    perspective: "TPP",
    playstyle: "смешанный",
    tags: ["среднячек"] as PlayerTag[],
    kd: 1.2,
    micRequired: false,
    note: "Для фана, без токсика.",
  },
];

async function bootstrapPosts() {
  const count = await prisma.post.count();
  if (count > 0) return;

  for (const post of seedPosts) {
    await prisma.post.create({ data: post });
  }
}

export async function GET() {
  await bootstrapPosts();

  const items = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: "Требуется вход через Discord." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const fallbackName =
      session.user.email?.split("@")[0] ||
      String(body.nickname ?? "").trim() ||
      "Player";
    const nickname = String(session.user.name ?? fallbackName).trim();
    const region = String(body.region ?? "");
    const mode = String(body.mode ?? "");
    const perspective = String(body.perspective ?? "TPP");
    const playstyle = String(body.playstyle ?? "");
    const tags = Array.isArray(body.tags) ? body.tags : [];
    const kd = Number(body.kd ?? 0);
    const micRequired = Boolean(body.micRequired);
    const note = String(body.note ?? "").trim();

    if (!region || !mode || !playstyle || !perspective) {
      return NextResponse.json(
        { error: "Не заполнены обязательные поля." },
        { status: 400 },
      );
    }

    const created = await prisma.post.create({
      data: {
        nickname,
        region,
        mode,
        perspective,
        playstyle,
        tags,
        kd,
        micRequired,
        note,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    const details =
      error instanceof Error ? error.message : "Unknown error while creating post.";
    return NextResponse.json(
      { error: `Не удалось создать заявку. ${details}` },
      { status: 500 },
    );
  }
}
