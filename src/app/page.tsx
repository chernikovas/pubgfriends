"use client";

import { useEffect, useMemo, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import Image from "next/image";
import {
  ChevronDown,
  Check,
  Crosshair,
  Eye,
  Gamepad2,
  Globe,
  LineChart,
  LogOut,
  MessageSquareText,
  Mic,
  MoonStar,
  Smile,
  SunMedium,
  UserCircle2,
  Shield,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";

type Region = "EU" | "RU" | "NA";
type Mode = "DUO" | "SQUAD";
type Perspective = "FPP" | "TPP";
type Playstyle = "спокойный" | "агрессивный" | "смешанный";
type PlayerTag =
  | "подпивасник"
  | "среднячек"
  | "про";

type LfgPost = {
  id: number;
  nickname: string;
  region: Region;
  mode: Mode;
  perspective: Perspective;
  playstyle: Playstyle;
  tags: PlayerTag[];
  kd: number;
  micRequired: boolean;
  note: string;
  isActive: boolean;
};

type ResponseStatus = "pending" | "accepted" | "rejected";

type ResponseItem = {
  id: number;
  postId: number;
  responderName: string;
  message?: string | null;
  status: ResponseStatus;
  createdAt: string;
  post: LfgPost;
  chatMessages?: Array<{ id: number; createdAt: string }>;
};

type ChatMessage = {
  id: number;
  authorName: string;
  text: string;
  createdAt: string;
};

type ThemeMode = "light" | "night";
type PostVisibilityFilter = "active" | "closed" | "all";

const TAG_OPTIONS: PlayerTag[] = [
  "подпивасник",
  "среднячек",
  "про",
];

const TAG_CLASS: Record<PlayerTag, string> = {
  подпивасник: "border-orange-500/30 bg-orange-100/60 text-orange-900",
  среднячек: "border-slate-400/40 bg-slate-100/70 text-slate-700",
  про: "border-emerald-500/30 bg-emerald-100/60 text-emerald-900",
};

function LabelWithIcon({
  icon,
  text,
}: {
  icon: React.ReactNode;
  text: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {icon}
      {text}
    </span>
  );
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function Home() {
  const { data: session, status } = useSession();
  const currentUserName = useMemo(() => {
    const name = session?.user?.name?.trim();
    if (name) return name;
    return session?.user?.email?.split("@")[0]?.trim() ?? "";
  }, [session?.user?.name, session?.user?.email]);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [posts, setPosts] = useState<LfgPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [region, setRegion] = useState<Region | "all">("all");
  const [mode, setMode] = useState<Mode | "all">("all");
  const [perspective, setPerspective] = useState<Perspective | "all">("all");
  const [playstyle, setPlaystyle] = useState<Playstyle | "all">("all");
  const [tagFilter, setTagFilter] = useState<PlayerTag | "all">("all");
  const [mic, setMic] = useState<"all" | "yes" | "no">("all");
  const [minKd, setMinKd] = useState(0);
  const [postVisibility, setPostVisibility] = useState<PostVisibilityFilter>("active");

  const [nickname, setNickname] = useState("");
  const [createRegion, setCreateRegion] = useState<Region>("RU");
  const [createMode, setCreateMode] = useState<Mode>("SQUAD");
  const [createPerspective, setCreatePerspective] = useState<Perspective>("TPP");
  const [createPlaystyle, setCreatePlaystyle] = useState<Playstyle>("смешанный");
  const [createTag, setCreateTag] = useState<PlayerTag>("подпивасник");
  const [kd, setKd] = useState(1);
  const [micRequired, setMicRequired] = useState(true);
  const [note, setNote] = useState("");
  const [playerStats, setPlayerStats] = useState<{
    kd: number;
    winRate: string;
    rank: string;
  } | null>(null);
  const [incomingResponses, setIncomingResponses] = useState<ResponseItem[]>([]);
  const [outgoingResponses, setOutgoingResponses] = useState<ResponseItem[]>([]);
  const [responseMessageByPost, setResponseMessageByPost] = useState<Record<number, string>>({});
  const [activeChatResponseId, setActiveChatResponseId] = useState<number | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [lastSeenMessageByResponse, setLastSeenMessageByResponse] = useState<Record<number, number>>({});

  useEffect(() => {
    const saved = window.localStorage.getItem("pubg-theme");
    const initialTheme: ThemeMode = saved === "night" ? "night" : "light";
    setTheme(initialTheme);
    document.body.setAttribute("data-theme", initialTheme);
  }, []);

  useEffect(() => {
    const savedFilters = window.localStorage.getItem("pubg-filters");
    if (!savedFilters) return;

    try {
      const parsed = JSON.parse(savedFilters) as {
        region?: Region | "all";
        mode?: Mode | "all";
        perspective?: Perspective | "all";
        playstyle?: Playstyle | "all";
        tagFilter?: PlayerTag | "all";
        mic?: "all" | "yes" | "no";
        minKd?: number;
        postVisibility?: PostVisibilityFilter;
      };

      if (parsed.region) setRegion(parsed.region);
      if (parsed.mode) setMode(parsed.mode);
      if (parsed.perspective) setPerspective(parsed.perspective);
      if (parsed.playstyle) setPlaystyle(parsed.playstyle);
      if (parsed.tagFilter) setTagFilter(parsed.tagFilter);
      if (parsed.mic) setMic(parsed.mic);
      if (typeof parsed.minKd === "number") setMinKd(parsed.minKd);
      if (parsed.postVisibility) setPostVisibility(parsed.postVisibility);
    } catch {
      window.localStorage.removeItem("pubg-filters");
    }
  }, []);

  useEffect(() => {
    const savedDraft = window.localStorage.getItem("pubg-post-draft");
    if (!savedDraft) return;

    try {
      const parsed = JSON.parse(savedDraft) as {
        createRegion?: Region;
        createMode?: Mode;
        createPerspective?: Perspective;
        createPlaystyle?: Playstyle;
        createTag?: PlayerTag;
        kd?: number;
        micRequired?: boolean;
        note?: string;
      };

      if (parsed.createRegion) setCreateRegion(parsed.createRegion);
      if (parsed.createMode) setCreateMode(parsed.createMode);
      if (parsed.createPerspective) setCreatePerspective(parsed.createPerspective);
      if (parsed.createPlaystyle) setCreatePlaystyle(parsed.createPlaystyle);
      if (parsed.createTag) setCreateTag(parsed.createTag);
      if (typeof parsed.kd === "number") setKd(parsed.kd);
      if (typeof parsed.micRequired === "boolean") setMicRequired(parsed.micRequired);
      if (typeof parsed.note === "string") setNote(parsed.note);
    } catch {
      window.localStorage.removeItem("pubg-post-draft");
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      "pubg-filters",
      JSON.stringify({
        region,
        mode,
        perspective,
        playstyle,
        tagFilter,
        mic,
        minKd,
        postVisibility,
      }),
    );
  }, [region, mode, perspective, playstyle, tagFilter, mic, minKd, postVisibility]);

  useEffect(() => {
    const saved = window.localStorage.getItem("pubg-seen-messages");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as Record<number, number>;
      setLastSeenMessageByResponse(parsed);
    } catch {
      window.localStorage.removeItem("pubg-seen-messages");
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      "pubg-seen-messages",
      JSON.stringify(lastSeenMessageByResponse),
    );
  }, [lastSeenMessageByResponse]);

  useEffect(() => {
    window.localStorage.setItem(
      "pubg-post-draft",
      JSON.stringify({
        createRegion,
        createMode,
        createPerspective,
        createPlaystyle,
        createTag,
        kd,
        micRequired,
        note,
      }),
    );
  }, [createRegion, createMode, createPerspective, createPlaystyle, createTag, kd, micRequired, note]);

  useEffect(() => {
    if (currentUserName) {
      setNickname(currentUserName);
    }
  }, [currentUserName]);

  useEffect(() => {
    const loadStats = async () => {
      if (status !== "authenticated") {
        setPlayerStats(null);
        return;
      }

      try {
        const response = await fetch("/api/me/stats", { cache: "no-store" });
        if (!response.ok) return;
        const data: { item: { kd: number; winRate: string; rank: string } } =
          await response.json();
        setPlayerStats(data.item);
      } catch {
        setPlayerStats(null);
      }
    };

    loadStats();
  }, [status]);


  useEffect(() => {
    const loadPosts = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        const response = await fetch("/api/lfg", { cache: "no-store" });
        if (!response.ok) throw new Error("Не удалось загрузить заявки.");
        const data: { items: LfgPost[] } = await response.json();
        setPosts(data.items);
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : "Ошибка загрузки данных.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, []);

  useEffect(() => {
    const loadResponses = async () => {
      if (status !== "authenticated") {
        setIncomingResponses([]);
        setOutgoingResponses([]);
        return;
      }

      try {
        const [incomingRes, outgoingRes] = await Promise.all([
          fetch("/api/responses?type=incoming", { cache: "no-store" }),
          fetch("/api/responses?type=outgoing", { cache: "no-store" }),
        ]);

        if (incomingRes.ok) {
          const data: { items: ResponseItem[] } = await incomingRes.json();
          setIncomingResponses(data.items);
        }
        if (outgoingRes.ok) {
          const data: { items: ResponseItem[] } = await outgoingRes.json();
          setOutgoingResponses(data.items);
        }
      } catch {
        setIncomingResponses([]);
        setOutgoingResponses([]);
      }
    };

    loadResponses();
  }, [status, posts.length]);

  useEffect(() => {
    if (!activeChatResponseId) return;

    const refreshChat = async () => {
      try {
        const response = await fetch(`/api/responses/${activeChatResponseId}/messages`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data: { items: ChatMessage[] } = await response.json();
        setChatMessages(data.items);
      } catch {
        // Silent polling fail; keep UI stable.
      }
    };

    const id = setInterval(refreshChat, 4000);
    return () => clearInterval(id);
  }, [activeChatResponseId]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "light" ? "night" : "light";
      document.body.setAttribute("data-theme", next);
      window.localStorage.setItem("pubg-theme", next);
      return next;
    });
  };

  const resetFilters = () => {
    setRegion("all");
    setMode("all");
    setPerspective("all");
    setPlaystyle("all");
    setTagFilter("all");
    setMic("all");
    setMinKd(0);
    setPostVisibility("active");
  };

  const sendResponse = async (postId: number) => {
    const message = (responseMessageByPost[postId] ?? "").trim();
    try {
      const response = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, message }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Не удалось откликнуться.");
      }

      const created: { item: ResponseItem } = await response.json();
      setOutgoingResponses((prev) => [created.item, ...prev]);
      setResponseMessageByPost((prev) => ({ ...prev, [postId]: "" }));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Ошибка отклика.");
    }
  };

  const updateResponseStatus = async (id: number, statusValue: ResponseStatus) => {
    try {
      const response = await fetch(`/api/responses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusValue }),
      });
      if (!response.ok) throw new Error("Не удалось обновить статус.");

      const data: { item: ResponseItem } = await response.json();
      setIncomingResponses((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: data.item.status } : r)),
      );
    } catch {
      setErrorMessage("Не удалось обновить отклик.");
    }
  };

  const filtered = useMemo(() => {
    return posts.filter((post) => {
      if (postVisibility === "active" && !post.isActive) return false;
      if (postVisibility === "closed" && post.isActive) return false;
      if (region !== "all" && post.region !== region) return false;
      if (mode !== "all" && post.mode !== mode) return false;
      if (perspective !== "all" && post.perspective !== perspective) return false;
      if (playstyle !== "all" && post.playstyle !== playstyle) return false;
      if (tagFilter !== "all" && !post.tags.includes(tagFilter)) return false;
      if (mic === "yes" && !post.micRequired) return false;
      if (mic === "no" && post.micRequired) return false;
      if (post.kd < minKd) return false;
      return true;
    });
  }, [posts, postVisibility, region, mode, perspective, playstyle, tagFilter, mic, minKd]);

  const outgoingByPostId = useMemo(() => {
    return new Map(outgoingResponses.map((r) => [r.postId, r]));
  }, [outgoingResponses]);
  const activePostsCount = useMemo(
    () => posts.filter((post) => post.isActive).length,
    [posts],
  );
  const regionsCount = useMemo(() => new Set(posts.map((post) => post.region)).size, [posts]);
  const duoCount = useMemo(() => posts.filter((post) => post.mode === "DUO").length, [posts]);
  const squadCount = useMemo(() => posts.filter((post) => post.mode === "SQUAD").length, [posts]);

  const openChat = async (responseId: number) => {
    try {
      const response = await fetch(`/api/responses/${responseId}/messages`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Не удалось открыть чат.");
      const data: { items: ChatMessage[] } = await response.json();
      setActiveChatResponseId(responseId);
      setChatMessages(data.items);
      const latestId = data.items[data.items.length - 1]?.id;
      if (latestId) {
        setLastSeenMessageByResponse((prev) => ({ ...prev, [responseId]: latestId }));
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Ошибка чата.");
    }
  };

  const sendChatMessage = async () => {
    if (!activeChatResponseId) return;
    const text = chatInput.trim();
    if (!text) return;

    try {
      const response = await fetch(`/api/responses/${activeChatResponseId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) throw new Error("Не удалось отправить сообщение.");
      const data: { item: ChatMessage } = await response.json();
      setChatMessages((prev) => [...prev, data.item]);
      setChatInput("");
      setLastSeenMessageByResponse((prev) => ({
        ...prev,
        [activeChatResponseId]: data.item.id,
      }));
    } catch {
      setErrorMessage("Не удалось отправить сообщение.");
    }
  };

  const closeMyPost = async (postId: number) => {
    try {
      const response = await fetch(`/api/posts/${postId}/close`, { method: "PATCH" });
      if (!response.ok) throw new Error("Не удалось закрыть заявку.");
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...post, isActive: false } : post)),
      );
    } catch {
      setErrorMessage("Не удалось закрыть заявку.");
    }
  };

  const hasNewMessage = (response: ResponseItem) => {
    const latest = response.chatMessages?.[0]?.id;
    if (!latest) return false;
    const seen = lastSeenMessageByResponse[response.id] ?? 0;
    return latest > seen;
  };

  const handleCreatePost = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) return;

    try {
      setErrorMessage("");
      const response = await fetch("/api/lfg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: trimmed,
          region: createRegion,
          mode: createMode,
          perspective: createPerspective,
          playstyle: createPlaystyle,
          tags: [createTag],
          kd,
          micRequired,
          note: note.trim(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Не удалось создать заявку.");
      }

      const data: { item: LfgPost } = await response.json();
      setPosts((prev) => [data.item, ...prev]);
      setNickname("");
      setKd(1);
      setMicRequired(true);
      setNote("");
      window.localStorage.removeItem("pubg-post-draft");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Ошибка при создании заявки.",
      );
    }
  };

  return (
    <div className="mx-auto w-[min(1100px,92vw)] py-8">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100">
            PUBGFriends
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
            Поиск команды для PUBG PC: фильтруй активные заявки, публикуй свой лобби-пост и
            переходи в чат с откликнувшимися игроками.
          </p>
        </div>
        <div className="pubg-header-tools ml-auto self-start">
          <button
            className="pubg-header-btn"
            onClick={toggleTheme}
            type="button"
            aria-label="Переключатель темы"
            title={`Текущая тема: ${theme === "light" ? "Светлая" : "Ночная"}`}
          >
            {theme === "light" ? <SunMedium size={16} /> : <MoonStar size={16} />}
          </button>
          {status === "authenticated" ? (
            <details className="pubg-menu relative">
              <summary className="pubg-profile-trigger">
                {session.user?.image ? (
                  <Image
                    src={session.user.image}
                    alt="avatar"
                    className="h-9 w-9 rounded-full object-cover"
                    width={36}
                    height={36}
                  />
                ) : (
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-100">
                    {getInitials(session.user?.name ?? "Игрок")}
                  </span>
                )}
                <span
                  className="max-w-32 truncate text-sm font-medium"
                  title={session.user?.name ?? "Игрок"}
                >
                  {session.user?.name ?? "Игрок"}
                </span>
                <ChevronDown size={14} />
              </summary>
              <div className="pubg-dropdown absolute right-0 z-20 mt-2 w-56 rounded-md p-1 shadow-lg">
                <div className="px-3 py-2 text-xs text-slate-600 dark:text-slate-200">
                  {session.user?.name ?? "Игрок"}
                </div>
                <div className="px-3 py-1 text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Игровые показатели
                </div>
                <div className="space-y-1 px-1 pb-1">
                  <div className="flex items-center justify-between rounded-md px-2 py-2 text-sm text-slate-700 dark:text-slate-100">
                    <span className="inline-flex items-center gap-2">
                      <Target size={14} />
                      K/D
                    </span>
                    <strong>{playerStats?.kd ?? "-"}</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-md px-2 py-2 text-sm text-slate-700 dark:text-slate-100">
                    <span className="inline-flex items-center gap-2">
                      <Trophy size={14} />
                      Win Rate
                    </span>
                    <strong>{playerStats?.winRate ?? "-"}</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-md px-2 py-2 text-sm text-slate-700 dark:text-slate-100">
                    <span className="inline-flex items-center gap-2">
                      <Shield size={14} />
                      Ранг
                    </span>
                    <strong>{playerStats?.rank ?? "-"}</strong>
                  </div>
                </div>
                <button
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                  onClick={() => signOut()}
                  type="button"
                >
                  <LogOut size={14} />
                  Выйти
                </button>
              </div>
            </details>
          ) : (
            <button
              className="pubg-header-btn"
              onClick={() => signIn("discord")}
              type="button"
            >
              Войти через Discord
            </button>
          )}
        </div>
      </header>

      <main className="grid gap-4">
        <section className="pubg-hero rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-xl font-semibold sm:text-2xl">Быстрый матчмейкинг для PUBG</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Фильтруй заявки, публикуй свою и переходи в чат с откликнувшимися. Интерфейс
                оптимизирован для быстрого отбора тиммейтов по стилю, режиму и K/D.
              </p>
            </div>
            <span className="pubg-outline rounded-full px-3 py-1 text-xs text-slate-700 dark:text-slate-200">
              Сейчас в выдаче: {filtered.length}
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <article className="pubg-kpi rounded-lg p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Активные заявки
              </p>
              <p className="mt-1 text-2xl font-semibold">{activePostsCount}</p>
            </article>
            <article className="pubg-kpi rounded-lg p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Покрытие регионов
              </p>
              <p className="mt-1 text-2xl font-semibold">{regionsCount}</p>
            </article>
            <article className="pubg-kpi rounded-lg p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                DUO
              </p>
              <p className="mt-1 text-2xl font-semibold">{duoCount}</p>
            </article>
            <article className="pubg-kpi rounded-lg p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                SQUAD
              </p>
              <p className="mt-1 text-2xl font-semibold">{squadCount}</p>
            </article>
          </div>
        </section>

        <section className="pubg-panel rounded-xl p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="pubg-section-title">Фильтры поиска</h2>
              <p className="pubg-section-subtitle">
                Выбери параметры, чтобы быстро найти подходящую команду.
              </p>
            </div>
            <button
              type="button"
              className="pubg-input rounded-md px-3 py-2 text-sm"
              onClick={resetFilters}
            >
              Сбросить фильтры
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Eye size={14} />} text="Показывать" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={postVisibility}
                onChange={(e) => setPostVisibility(e.target.value as PostVisibilityFilter)}
              >
                <option value="active">Только активные</option>
                <option value="closed">Только закрытые</option>
                <option value="all">Все</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Globe size={14} />} text="Регион" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={region}
                onChange={(e) => setRegion(e.target.value as Region | "all")}
              >
                <option value="all">Все</option>
                <option value="EU">EU</option>
                <option value="RU">RU</option>
                <option value="NA">NA</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Gamepad2 size={14} />} text="Режим" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={mode}
                onChange={(e) => setMode(e.target.value as Mode | "all")}
              >
                <option value="all">Все</option>
                <option value="DUO">DUO</option>
                <option value="SQUAD">SQUAD</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Crosshair size={14} />} text="Перспектива" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={perspective}
                onChange={(e) => setPerspective(e.target.value as Perspective | "all")}
              >
                <option value="all">Любая</option>
                <option value="TPP">TPP</option>
                <option value="FPP">FPP</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Mic size={14} />} text="Микрофон" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={mic}
                onChange={(e) => setMic(e.target.value as "all" | "yes" | "no")}
              >
                <option value="all">Не важно</option>
                <option value="yes">Только с микрофоном</option>
                <option value="no">Без микрофона</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Zap size={14} />} text="Стиль игры" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={playstyle}
                onChange={(e) => setPlaystyle(e.target.value as Playstyle | "all")}
              >
                <option value="all">Любой</option>
                <option value="спокойный">Спокойный</option>
                <option value="агрессивный">Агрессивный</option>
                <option value="смешанный">Смешанный</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Smile size={14} />} text="Мем-тег" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value as PlayerTag | "all")}
              >
                <option value="all">Любой</option>
                {TAG_OPTIONS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<LineChart size={14} />} text="Минимальный K/D" />
              <input
                className="pubg-input rounded-md px-3 py-2"
                type="number"
                min={0}
                step={0.1}
                value={minKd}
                onChange={(e) => setMinKd(Number(e.target.value) || 0)}
              />
            </label>
          </div>
        </section>

        {status === "authenticated" ? (
          <section className="pubg-panel rounded-xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="pubg-section-title">Отклики</h2>
              <span className="pubg-card-caption">
                Входящие: {incomingResponses.length} • Исходящие: {outgoingResponses.length}
              </span>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <h3 className="pubg-subsection-title">Входящие на мои заявки</h3>
                {incomingResponses.length === 0 ? (
                  <p className="pubg-card-caption">Пока пусто.</p>
                ) : (
                  incomingResponses.slice(0, 4).map((r) => (
                    <article key={r.id} className="rounded-md border border-slate-300/40 p-3">
                      <p className="text-sm">
                        <strong>{r.responderName}</strong> откликнулся на заявку{" "}
                        <strong>{r.post.mode}</strong>
                        {hasNewMessage(r) ? (
                          <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            новое
                          </span>
                        ) : null}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="pubg-card-caption">Статус: {r.status}</span>
                        <button
                          className="pubg-input inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs"
                          type="button"
                          onClick={() => updateResponseStatus(r.id, "accepted")}
                        >
                          <Check size={12} /> Принять
                        </button>
                        <button
                          className="pubg-input inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs"
                          type="button"
                          onClick={() => updateResponseStatus(r.id, "rejected")}
                        >
                          <X size={12} /> Отклонить
                        </button>
                        <button
                          className="pubg-input inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs"
                          type="button"
                          onClick={() => openChat(r.id)}
                        >
                          Чат
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
              <div className="space-y-2">
                <h3 className="pubg-subsection-title">Мои исходящие отклики</h3>
                {outgoingResponses.length === 0 ? (
                  <p className="pubg-card-caption">Пока пусто.</p>
                ) : (
                  outgoingResponses.slice(0, 4).map((r) => (
                    <article key={r.id} className="rounded-md border border-slate-300/40 p-3">
                      <p className="text-sm">
                        Заявка <strong>{r.post.nickname}</strong> ({r.post.mode})
                        {hasNewMessage(r) ? (
                          <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            новое
                          </span>
                        ) : null}
                      </p>
                      <p className="pubg-card-caption mt-1">Статус: {r.status}</p>
                      <button
                        className="pubg-input mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs"
                        type="button"
                        onClick={() => openChat(r.id)}
                      >
                        Чат
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
            {activeChatResponseId ? (
              <div className="mt-4 rounded-md border border-slate-300/40 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Чат по отклику #{activeChatResponseId}</h4>
                  <button
                    className="pubg-input rounded-md px-2 py-1 text-xs"
                    type="button"
                    onClick={() => setActiveChatResponseId(null)}
                  >
                    Закрыть чат
                  </button>
                </div>
                <div className="max-h-44 space-y-2 overflow-auto rounded-md border border-slate-300/30 p-2">
                  {chatMessages.length === 0 ? (
                    <p className="pubg-card-caption">Сообщений пока нет.</p>
                  ) : (
                    chatMessages.map((m) => (
                      <div key={m.id} className="rounded-md bg-slate-100/70 px-2 py-1 text-sm dark:bg-slate-800/60">
                        <strong className="mr-1">{m.authorName}:</strong>
                        <span>{m.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    className="pubg-input rounded-md px-2 py-1 text-sm"
                    placeholder="Написать сообщение..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                  <button
                    className="pubg-accent rounded-md px-3 py-1 text-sm"
                    type="button"
                    onClick={sendChatMessage}
                  >
                    Отправить
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="pubg-panel rounded-xl p-5">
          <div className="mb-3">
            <h2 className="pubg-section-title">Создать заявку на поиск команды</h2>
            <p className="pubg-section-subtitle">
              Заполни поля и оставь короткий комментарий, чтобы быстрее найти своих.
            </p>
          </div>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleCreatePost}>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<UserCircle2 size={14} />} text="Ник" />
              <input
                className="pubg-input rounded-md px-3 py-2"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                disabled={status === "authenticated"}
                required
              />
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Globe size={14} />} text="Регион" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={createRegion}
                onChange={(e) => setCreateRegion(e.target.value as Region)}
              >
                <option value="EU">EU</option>
                <option value="RU">RU</option>
                <option value="NA">NA</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Gamepad2 size={14} />} text="Режим" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={createMode}
                onChange={(e) => setCreateMode(e.target.value as Mode)}
              >
                <option value="DUO">DUO</option>
                <option value="SQUAD">SQUAD</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Crosshair size={14} />} text="Перспектива" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={createPerspective}
                onChange={(e) => setCreatePerspective(e.target.value as Perspective)}
              >
                <option value="TPP">TPP</option>
                <option value="FPP">FPP</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<LineChart size={14} />} text="K/D" />
              <input
                className="pubg-input rounded-md px-3 py-2"
                type="number"
                min={0}
                step={0.1}
                value={kd}
                onChange={(e) => setKd(Number(e.target.value) || 0)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Zap size={14} />} text="Стиль игры" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={createPlaystyle}
                onChange={(e) => setCreatePlaystyle(e.target.value as Playstyle)}
              >
                <option value="спокойный">Спокойный</option>
                <option value="агрессивный">Агрессивный</option>
                <option value="смешанный">Смешанный</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Smile size={14} />} text="Мем-тег" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={createTag}
                onChange={(e) => setCreateTag(e.target.value as PlayerTag)}
              >
                {TAG_OPTIONS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <LabelWithIcon icon={<Mic size={14} />} text="Микрофон" />
              <select
                className="pubg-input rounded-md px-3 py-2"
                value={String(micRequired)}
                onChange={(e) => setMicRequired(e.target.value === "true")}
              >
                <option value="true">Нужен</option>
                <option value="false">Не обязателен</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm sm:col-span-2">
              <LabelWithIcon icon={<MessageSquareText size={14} />} text="Комментарий" />
              <textarea
                className="pubg-input rounded-md px-3 py-2"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button
              className="pubg-accent rounded-md px-4 py-2 sm:col-span-2"
              type="submit"
              disabled={status !== "authenticated"}
            >
              {status === "authenticated" ? "Опубликовать" : "Нужен вход через Discord"}
            </button>
          </form>
        </section>

        <section className="pubg-panel rounded-xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="pubg-section-title">Активные заявки</h2>
            <span className="pubg-outline rounded-full px-3 py-1 text-xs text-slate-700 dark:text-slate-200">
              Найдено: {filtered.length}
            </span>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {errorMessage ? (
              <p className="rounded-md border border-red-300/70 bg-red-100/70 px-3 py-2 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {errorMessage}
              </p>
            ) : loading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <article key={index} className="pubg-card rounded-lg p-4">
                  <div className="pubg-skeleton h-5 w-36" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <div className="pubg-skeleton h-6 w-20" />
                    <div className="pubg-skeleton h-6 w-24" />
                    <div className="pubg-skeleton h-6 w-24" />
                    <div className="pubg-skeleton h-6 w-20" />
                  </div>
                  <div className="pubg-divider" />
                  <div className="space-y-2">
                    <div className="pubg-skeleton h-4 w-full" />
                    <div className="pubg-skeleton h-4 w-4/5" />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="pubg-skeleton h-4 w-28" />
                    <div className="pubg-skeleton h-8 w-28 rounded-md" />
                  </div>
                </article>
              ))
            ) : filtered.length === 0 ? (
              <article className="rounded-md border border-slate-300/70 bg-slate-100/70 px-4 py-4 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300 lg:col-span-2">
                <p className="font-medium">Нет заявок по этим фильтрам.</p>
                <p className="mt-1 text-sm">
                  Попробуй снизить минимальный K/D, расширить регион или сбросить фильтры.
                </p>
              </article>
            ) : (
              filtered.map((post) => (
                <article key={post.id} className="pubg-card rounded-lg p-4">
                  <strong className="pubg-nickname block text-lg font-bold tracking-tight text-slate-950">
                    {post.nickname}
                  </strong>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <span className="pubg-outline pubg-meta-badge">
                      <span className="inline-flex items-center gap-1">
                        <Globe size={12} />
                        {post.region}
                      </span>
                    </span>
                    <span className="pubg-outline pubg-meta-badge">
                      <span className="inline-flex items-center gap-1">
                        <Gamepad2 size={12} />
                        {post.mode}
                      </span>
                    </span>
                    <span className="pubg-outline pubg-meta-badge">
                      <span className="inline-flex items-center gap-1">
                        <Crosshair size={12} />
                        {post.perspective}
                      </span>
                    </span>
                    <span className="pubg-outline pubg-meta-badge">
                      <span className="inline-flex items-center gap-1">
                        <Zap size={12} />
                        {post.playstyle}
                      </span>
                    </span>
                    <span className="pubg-outline pubg-meta-badge">
                      <span className="inline-flex items-center gap-1">
                        <LineChart size={12} />
                        K/D {post.kd}
                      </span>
                    </span>
                    <span className="pubg-outline pubg-meta-badge">
                      <span className="inline-flex items-center gap-1">
                        <Mic size={12} />
                        {post.micRequired ? "Mic On" : "Mic Optional"}
                      </span>
                    </span>
                    {post.tags.map((tag) => (
                      <span
                        key={`${post.id}-${tag}`}
                        className={`pubg-meta-badge border ${TAG_CLASS[tag]}`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Crosshair size={12} />
                          {tag}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="pubg-divider" />
                  <p className="pubg-note mt-2 text-sm font-medium text-slate-700">
                    {post.note || "Без комментария"}
                  </p>
                  <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                    <span className="pubg-card-caption">
                      {post.isActive ? "Подходит по фильтрам" : "Заявка закрыта"}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        className="pubg-input hidden rounded-md px-2 py-1 text-xs sm:block"
                        placeholder="Сообщение"
                        value={responseMessageByPost[post.id] ?? ""}
                        onChange={(e) =>
                          setResponseMessageByPost((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        className="pubg-accent rounded-md px-3 py-1 text-sm"
                        type="button"
                        onClick={() => sendResponse(post.id)}
                        disabled={
                          status !== "authenticated" ||
                          post.nickname === currentUserName ||
                          !post.isActive ||
                          outgoingByPostId.has(post.id)
                        }
                      >
                        {outgoingByPostId.has(post.id) ? "Уже отправлено" : "Откликнуться"}
                      </button>
                      {post.nickname === currentUserName && post.isActive ? (
                        <button
                          className="pubg-input rounded-md px-3 py-1 text-sm"
                          type="button"
                          onClick={() => closeMyPost(post.id)}
                        >
                          Закрыть
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
