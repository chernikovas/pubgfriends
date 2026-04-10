import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserName } from "@/lib/current-user";

const rankPool = ["Bronze II", "Silver I", "Gold IV", "Platinum V", "Diamond V"];
const PUBG_BASE_URL = "https://api.pubg.com";
const DEFAULT_PLATFORM = process.env.PUBG_PLATFORM ?? "steam";

function seedFromName(name: string) {
  const sum = [...name].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    kd: Number((1.0 + (sum % 23) / 10).toFixed(1)),
    winRate: Number((5 + (sum % 20)).toFixed(1)),
    rank: rankPool[sum % rankPool.length],
  };
}

type PubgStats = {
  kd: number;
  winRate: number;
  rank: string;
};

async function pubgRequest<T>(path: string): Promise<T> {
  const apiKey = process.env.PUBG_API_KEY;
  if (!apiKey) {
    throw new Error("PUBG_API_KEY is not configured.");
  }

  const response = await fetch(`${PUBG_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/vnd.api+json",
      "Accept-Encoding": "gzip",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`PUBG API error ${response.status}: ${details}`);
  }

  return (await response.json()) as T;
}

function pickBestMode(gameModeStats: Record<string, { roundsPlayed?: number }>) {
  const candidateModes = ["squad-fpp", "squad", "duo-fpp", "duo", "solo-fpp", "solo"];
  let bestMode = candidateModes[0];
  let bestRounds = -1;

  for (const mode of candidateModes) {
    const rounds = gameModeStats[mode]?.roundsPlayed ?? 0;
    if (rounds > bestRounds) {
      bestRounds = rounds;
      bestMode = mode;
    }
  }

  return bestMode;
}

async function fetchPubgStats(playerName: string): Promise<PubgStats> {
  const platform = DEFAULT_PLATFORM;

  const playerSearch = await pubgRequest<{
    data: Array<{ id: string }>;
  }>(`/shards/${platform}/players?filter[playerNames]=${encodeURIComponent(playerName)}`);

  const playerId = playerSearch.data?.[0]?.id;
  if (!playerId) {
    throw new Error("Player not found in PUBG API.");
  }

  const lifetime = await pubgRequest<{
    data: {
      attributes: {
        gameModeStats: Record<
          string,
          {
            roundsPlayed?: number;
            wins?: number;
            kills?: number;
            deaths?: number;
          }
        >;
      };
    };
  }>(`/shards/${platform}/players/${playerId}/seasons/lifetime`);

  const mode = pickBestMode(lifetime.data.attributes.gameModeStats);
  const modeStats = lifetime.data.attributes.gameModeStats[mode] ?? {};
  const roundsPlayed = modeStats.roundsPlayed ?? 0;
  const wins = modeStats.wins ?? 0;
  const kills = modeStats.kills ?? 0;
  const deaths = modeStats.deaths ?? 0;

  const kd = Number((kills / Math.max(deaths, 1)).toFixed(1));
  const winRate = Number(((wins / Math.max(roundsPlayed, 1)) * 100).toFixed(1));
  let rank = "Unranked";

  try {
    const seasons = await pubgRequest<{
      data: Array<{ id: string; attributes?: { isCurrentSeason?: boolean } }>;
    }>(`/shards/${platform}/seasons`);

    const currentSeasonId =
      seasons.data.find((s) => s.attributes?.isCurrentSeason)?.id ?? seasons.data[0]?.id;

    if (currentSeasonId) {
      const ranked = await pubgRequest<{
        data: {
          attributes: {
            rankedGameModeStats?: Record<
              string,
              { currentTier?: { tier?: string; subTier?: string } }
            >;
          };
        };
      }>(`/shards/${platform}/players/${playerId}/seasons/${currentSeasonId}/ranked`);

      const rankedModes = ranked.data.attributes.rankedGameModeStats ?? {};
      const rankedMode =
        rankedModes["squad-fpp"] ??
        rankedModes["squad"] ??
        rankedModes["duo-fpp"] ??
        rankedModes["duo"] ??
        rankedModes["solo-fpp"] ??
        rankedModes["solo"];

      const tier = rankedMode?.currentTier?.tier;
      const subTier = rankedMode?.currentTier?.subTier;
      if (tier) {
        rank = `${tier}${subTier ? ` ${subTier}` : ""}`;
      }
    }
  } catch {
    // Ranked can be unavailable for some users/platforms; keep graceful fallback.
  }

  return { kd, winRate, rank };
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const currentName = resolveSessionUserName(session?.user);
  if (!currentName) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const playerName =
    process.env.PUBG_PLAYER_NAME?.trim() || currentName;

  let stat = await prisma.playerStat.findUnique({ where: { playerName } });

  try {
    const liveStats = await fetchPubgStats(playerName);
    stat = await prisma.playerStat.upsert({
      where: { playerName },
      create: {
        playerName,
        kd: liveStats.kd,
        winRate: liveStats.winRate,
        rank: liveStats.rank,
      },
      update: {
        kd: liveStats.kd,
        winRate: liveStats.winRate,
        rank: liveStats.rank,
      },
    });
  } catch {
    if (!stat) {
      const seeded = seedFromName(playerName);
      stat = await prisma.playerStat.create({
        data: {
          playerName,
          kd: seeded.kd,
          winRate: seeded.winRate,
          rank: seeded.rank,
        },
      });
    }
  }

  return NextResponse.json({
    item: {
      kd: stat.kd,
      winRate: `${stat.winRate}%`,
      rank: stat.rank,
    },
  });
}
