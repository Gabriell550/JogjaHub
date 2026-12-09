"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/src/constants/routes";
import {
  chatApi,
  type ChatConversation,
  type ChatMessage,
  type ChatRole,
} from "@/src/lib/chatApi";
import { requestMessage } from "@/src/hooks/useApiRequest";
import { notifyChatUpdated } from "@/src/hooks/useUnreadChatCount";
import type { ServiceTenant } from "@/src/types/service";

interface ChatWorkspaceProps {
  role: ChatRole;
  initialConversationId?: number | null;
  initialTenantUuid?: string | null;
}

function formatThreadTime(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function formatBubbleTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AvatarBadge({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "md";
}) {
  const [broken, setBroken] = useState(false);
  const initial = name.trim().slice(0, 1).toUpperCase() || "J";
  const boxClass = size === "sm" ? "h-9 w-9 text-sm" : "h-11 w-11 text-base";

  if (avatarUrl && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setBroken(true)}
        className={`${boxClass} shrink-0 rounded-full border border-[var(--chat-border)] object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${boxClass} flex shrink-0 items-center justify-center rounded-full border border-[var(--chat-border)] bg-[var(--chat-soft)] font-display font-bold text-[var(--chat-primary)]`}
    >
      {initial}
    </span>
  );
}

export function ChatWorkspace({
  role,
  initialConversationId = null,
  initialTenantUuid = null,
}: ChatWorkspaceProps) {
  const router = useRouter();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [inboxLoading, setInboxLoading] = useState(true);
  const [inboxError, setInboxError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(initialConversationId);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  // New chat tenant picker (customer only)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tenantQuery, setTenantQuery] = useState("");
  const [tenants, setTenants] = useState<ServiceTenant[]>([]);
  const [tenantsLoading, setTenantsLoading] = useState(false);
  const [tenantsError, setTenantsError] = useState("");
  const [startingTenantUuid, setStartingTenantUuid] = useState<string | null>(null);

  // Active conversation messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadedConversationId, setLoadedConversationId] = useState<number | null>(null);
  const [messagesError, setMessagesError] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loadingOlder, setLoadingOlder] = useState(false);

  // Composer
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevLatestIdRef = useRef<number | null>(null);
  const startedTenantRef = useRef<string | null>(null);
  const messagesLoading = selectedId !== null && loadedConversationId !== selectedId;

  const peerOf = useCallback(
    (item: ChatConversation) => (role === "customer" ? item.tenant : item.customer),
    [role],
  );

  const upsertConversation = useCallback((incoming: ChatConversation) => {
    setConversations((previous) => {
      const rest = previous.filter((item) => item.id !== incoming.id);
      return [incoming, ...rest];
    });
  }, []);

  const fetchInbox = useCallback(
    async (silent = false) => {
      try {
        const response = await chatApi.list(role);
        setConversations(response.data ?? []);
        setInboxError("");
      } catch (error) {
        if (!silent) {
          setInboxError(requestMessage(error));
        }
      } finally {
        setInboxLoading(false);
      }
    },
    [role],
  );

  function handleManualRefreshInbox() {
    setInboxLoading(true);
    setInboxError("");
    void fetchInbox(false);
  }

  useEffect(() => {
    let active = true;

    const load = (silent: boolean) => {
      chatApi
        .list(role)
        .then((response) => {
          if (!active) return;
          setConversations(response.data ?? []);
          setInboxError("");
        })
        .catch((error) => {
          if (!active || silent) return;
          setInboxError(requestMessage(error));
        })
        .finally(() => {
          if (active) setInboxLoading(false);
        });
    };

    load(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        load(true);
      }
    }, 12_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [role]);

  // If customer came from a service/tenant card via ?tenant=<uuid>, open or create that thread.
  useEffect(() => {
    if (role !== "customer" || !initialTenantUuid || startedTenantRef.current === initialTenantUuid) {
      return;
    }
    startedTenantRef.current = initialTenantUuid;
    let active = true;
    chatApi
      .startWithTenant(initialTenantUuid)
      .then((response) => {
        if (!active || !response.data) return;
        upsertConversation(response.data);
        setSelectedId(response.data.id);
        notifyChatUpdated();
        router.replace(`${ROUTES.dashboardChat}?conversation=${response.data.id}`);
      })
      .catch((error) => {
        if (active) setInboxError(requestMessage(error));
      });
    return () => {
      active = false;
    };
  }, [initialTenantUuid, role, router, upsertConversation]);

  // Load approved tenants when customer opens "+ Chat Baru" picker.
  useEffect(() => {
    if (role !== "customer" || !pickerOpen) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setTenantsLoading(true);
      setTenantsError("");
      chatApi
        .listTenants(tenantQuery, controller.signal)
        .then((response) => {
          if (!controller.signal.aborted) {
            setTenants(response.data ?? []);
          }
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            setTenantsError(requestMessage(error));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setTenantsLoading(false);
          }
        });
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [pickerOpen, role, tenantQuery]);

  const mergeMessages = useCallback((incoming: ChatMessage[], replace = false) => {
    setMessages((previous) => {
      const map = new Map<number, ChatMessage>();
      if (!replace) {
        previous.forEach((item) => map.set(item.id, item));
      }
      incoming.forEach((item) => map.set(item.id, item));
      return [...map.values()].sort((a, b) => a.id - b.id);
    });
  }, []);

  const fetchMessages = useCallback(
    async (conversationId: number, targetPage = 1, replace = false, silent = false) => {
      try {
        const response = await chatApi.messages(role, conversationId, targetPage);
        const list = response.data ?? [];
        mergeMessages(list, replace);
        setLoadedConversationId(conversationId);
        setPage(targetPage);
        setLastPage(response.last_page ?? 1);
        setMessagesError("");

        const hasUnreadIncoming = list.some((item) => !item.is_mine && !item.read_at);
        if (hasUnreadIncoming) {
          await chatApi.markRead(role, conversationId).catch(() => undefined);
          setConversations((previous) =>
            previous.map((item) =>
              item.id === conversationId ? { ...item, unread_count: 0 } : item,
            ),
          );
          notifyChatUpdated();
        }
      } catch (error) {
        if (!silent) {
          setMessagesError(requestMessage(error));
          setLoadedConversationId(conversationId);
        }
      }
    },
    [mergeMessages, role],
  );

  // Poll messages for currently selected conversation.
  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    prevLatestIdRef.current = null;

    const loadInitial = async () => {
      if (!active) return;
      await fetchMessages(selectedId, 1, true, false);
    };

    void loadInitial();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && active) {
        void fetchMessages(selectedId, 1, false, true);
      }
    }, 5_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [fetchMessages, selectedId]);

  // Smooth scroll to bottom when a newer message appears.
  useEffect(() => {
    const latestId = messages.length ? messages[messages.length - 1].id : null;
    if (latestId !== null && latestId !== prevLatestIdRef.current) {
      prevLatestIdRef.current = latestId;
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  async function handleStartTenantChat(tenantUuid: string) {
    if (startingTenantUuid) return;
    setStartingTenantUuid(tenantUuid);
    setTenantsError("");
    try {
      const response = await chatApi.startWithTenant(tenantUuid);
      if (response.data) {
        upsertConversation(response.data);
        setSelectedId(response.data.id);
        setPickerOpen(false);
        setTenantQuery("");
        notifyChatUpdated();
      }
    } catch (error) {
      setTenantsError(requestMessage(error));
    } finally {
      setStartingTenantUuid(null);
    }
  }

  async function handleLoadOlder() {
    if (!selectedId || loadingOlder || page >= lastPage) return;
    setLoadingOlder(true);
    try {
      const nextPage = page + 1;
      const response = await chatApi.messages(role, selectedId, nextPage);
      mergeMessages(response.data ?? [], false);
      setPage(nextPage);
      setLastPage(response.last_page ?? lastPage);
    } catch (error) {
      setMessagesError(requestMessage(error));
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendCurrentDraft() {
    const body = draft.trim();
    if (!selectedId || !body || sending) return;
    setSending(true);
    setSendError("");
    try {
      const response = await chatApi.send(role, selectedId, body);
      if (response.data) {
        mergeMessages([response.data], false);
        setConversations((previous) => {
          const target = previous.find((item) => item.id === selectedId);
          if (!target) return previous;
          const updated: ChatConversation = {
            ...target,
            latest_message: {
              body: response.data.body,
              created_at: response.data.created_at,
            },
            updated_at: response.data.created_at,
          };
          return [updated, ...previous.filter((item) => item.id !== selectedId)];
        });
      }
      setDraft("");
      notifyChatUpdated();
    } catch (error) {
      setSendError(requestMessage(error));
    } finally {
      setSending(false);
    }
  }

  function handleComposerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendCurrentDraft();
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendCurrentDraft();
    }
  }

  const categories = useMemo(
    () =>
      role === "customer"
        ? [...new Set(conversations.flatMap((item) => item.tenant.categories ?? []))].sort()
        : [],
    [conversations, role],
  );

  const filters = useMemo(
    () => [
      { key: "all", label: "Semua" },
      { key: "unread", label: "Belum dibaca" },
      ...categories.map((name) => ({ key: `category:${name}`, label: name })),
    ],
    [categories],
  );

  const activeFilter = filters.some((item) => item.key === filter) ? filter : "all";
  const unreadThreads = conversations.filter((item) => item.unread_count > 0).length;
  const totalUnread = conversations.reduce((sum, item) => sum + (item.unread_count ?? 0), 0);

  const visibleConversations = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("id-ID");
    return conversations.filter((item) => {
      if (activeFilter === "unread" && item.unread_count <= 0) return false;
      if (
        activeFilter.startsWith("category:") &&
        !item.tenant.categories?.includes(activeFilter.slice(9))
      ) {
        return false;
      }
      if (!normalized) return true;
      const peerName = peerOf(item).name.toLocaleLowerCase("id-ID");
      const preview = item.latest_message?.body.toLocaleLowerCase("id-ID") ?? "";
      return peerName.includes(normalized) || preview.includes(normalized);
    });
  }, [activeFilter, conversations, peerOf, query]);

  const activeConversation = conversations.find((item) => item.id === selectedId) ?? null;
  const activePeer = activeConversation ? peerOf(activeConversation) : null;

  const themeVars: CSSProperties & Record<`--chat-${string}`, string> =
    role === "customer"
      ? {
          "--chat-primary": "var(--customer-primary, #A04100)",
          "--chat-soft": "var(--customer-primary-soft, #FFF0E5)",
          "--chat-bg": "var(--customer-background, #FFF8F2)",
          "--chat-surface": "var(--customer-surface, #FFFCF8)",
          "--chat-border": "var(--customer-border, #E2BFB0)",
          "--chat-text": "var(--customer-text, #121C2A)",
          "--chat-muted": "var(--customer-muted, #5A4136)",
        }
      : {
          "--chat-primary": "#A04100",
          "--chat-soft": "#FFF0E5",
          "--chat-bg": "#FFF8F2",
          "--chat-surface": "#FFFCF8",
          "--chat-border": "#E2BFB0",
          "--chat-text": "#121C2A",
          "--chat-muted": "#5A4136",
        };

  return (
    <section
      style={themeVars}
      aria-label={role === "customer" ? "Pesan dengan tenant" : "Pesan pelanggan"}
      className="flex min-h-[calc(100dvh-9rem)] flex-col gap-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[var(--chat-primary)]">
            {role === "customer" ? "Pesan Customer" : "Inbox Tenant"}
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-[-0.03em] text-[var(--chat-text)] sm:text-3xl">
            {role === "customer" ? "Chat dengan Tenant" : "Chat Pelanggan"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {totalUnread > 0 ? (
            <span className="inline-flex min-h-9 items-center rounded-full bg-[var(--chat-primary)] px-3 text-xs font-bold text-white">
              {totalUnread} belum dibaca
            </span>
          ) : null}
          {role === "customer" ? (
            <button
              type="button"
              onClick={() => setPickerOpen((open) => !open)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--chat-primary)] px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-primary)]"
            >
              <span aria-hidden="true">{pickerOpen ? "×" : "+"}</span>
              {pickerOpen ? "Tutup daftar tenant" : "Chat baru"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleManualRefreshInbox}
            disabled={inboxLoading}
            className="inline-flex min-h-11 items-center rounded-full border border-[var(--chat-border)] bg-[var(--chat-surface)] px-4 text-sm font-semibold text-[var(--chat-text)] transition-colors hover:bg-[var(--chat-soft)] disabled:opacity-55"
          >
            Muat ulang
          </button>
        </div>
      </header>

      {role === "customer" && pickerOpen ? (
        <div className="rounded-2xl border border-[var(--chat-border)] bg-[var(--chat-surface)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--chat-text)]">
                Mulai percakapan baru
              </h2>
              <p className="text-xs text-[var(--chat-muted)]">
                Pilih usaha lokal terverifikasi untuk menanyakan ketersediaan jadwal atau detail layanan.
              </p>
            </div>
            <div className="w-full sm:w-72">
              <label htmlFor="chat-tenant-search" className="sr-only">
                Cari nama tenant
              </label>
              <input
                id="chat-tenant-search"
                type="search"
                value={tenantQuery}
                onChange={(event) => setTenantQuery(event.target.value)}
                placeholder="Cari nama usaha atau layanan..."
                className="min-h-11 w-full rounded-full border border-[var(--chat-border)] bg-[var(--chat-bg)] px-4 text-sm text-[var(--chat-text)] placeholder:text-[var(--chat-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-primary)]"
              />
            </div>
          </div>

          {tenantsError ? (
            <p role="alert" className="mt-3 text-sm font-medium text-[#B91C1C]">
              {tenantsError}
            </p>
          ) : null}

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {tenantsLoading ? (
              <p role="status" className="col-span-full py-4 text-sm text-[var(--chat-muted)]">
                Memuat daftar tenant...
              </p>
            ) : tenants.length === 0 ? (
              <p className="col-span-full py-4 text-sm text-[var(--chat-muted)]">
                Tidak ada tenant yang cocok dengan pencarianmu.
              </p>
            ) : (
              tenants.map((tenant) => {
                const uuid = tenant.uuid ?? "";
                const busy = startingTenantUuid === uuid;
                return (
                  <button
                    key={uuid || tenant.business_name}
                    type="button"
                    disabled={!uuid || Boolean(startingTenantUuid)}
                    onClick={() => uuid && void handleStartTenantChat(uuid)}
                    className="flex min-h-16 items-center gap-3 rounded-xl border border-[var(--chat-border)] bg-[var(--chat-bg)] p-3 text-left transition-colors hover:border-[var(--chat-primary)] hover:bg-[var(--chat-soft)] disabled:opacity-55"
                  >
                    <AvatarBadge
                      name={tenant.business_name}
                      avatarUrl={tenant.logo_url}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[var(--chat-text)]">
                        {tenant.business_name}
                      </p>
                      <p className="truncate text-xs text-[var(--chat-muted)]">
                        {busy
                          ? "Membuka percakapan..."
                          : tenant.categories?.map((cat) => cat.name).join(" · ") ||
                            "Usaha lokal JogjaHub"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      <div className="grid min-h-[540px] flex-1 overflow-hidden rounded-2xl border border-[var(--chat-border)] bg-[var(--chat-surface)] lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[370px_minmax(0,1fr)]">
        {/* Left pane: Inbox */}
        <aside
          aria-label="Daftar percakapan"
          className={`flex min-h-0 flex-col border-r border-[var(--chat-border)] bg-[var(--chat-surface)] ${
            selectedId ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="space-y-3 border-b border-[var(--chat-border)] p-4">
            <div className="relative flex items-center">
              <label htmlFor="chat-inbox-search" className="sr-only">
                {role === "customer"
                  ? "Cari tenant atau pesan terakhir"
                  : "Cari pelanggan atau pesan terakhir"}
              </label>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--chat-muted)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id="chat-inbox-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  role === "customer"
                    ? "Cari tenant atau pesan..."
                    : "Cari pelanggan atau pesan..."
                }
                className="min-h-11 w-full rounded-full border border-[var(--chat-border)] bg-[var(--chat-bg)] pl-10 pr-9 text-sm text-[var(--chat-text)] placeholder:text-[var(--chat-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-primary)]"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Hapus pencarian"
                  onClick={() => setQuery("")}
                  className="absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-[var(--chat-muted)] hover:bg-[var(--chat-soft)] hover:text-[var(--chat-text)]"
                >
                  ×
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter percakapan">
              {filters.map((option) => {
                const active = activeFilter === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(option.key)}
                    className={`min-h-9 rounded-full px-3 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--chat-primary)] text-white"
                        : "border border-[var(--chat-border)] bg-[var(--chat-bg)] text-[var(--chat-muted)] hover:bg-[var(--chat-soft)] hover:text-[var(--chat-text)]"
                    }`}
                  >
                    {option.label}
                    {option.key === "unread" && unreadThreads > 0 ? ` · ${unreadThreads}` : ""}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-[var(--chat-border)]/70">
            {inboxError ? (
              <div role="alert" className="m-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
                <p className="font-semibold">Percakapan belum dapat dimuat.</p>
                <p className="mt-1 text-xs">{inboxError}</p>
                <button
                  type="button"
                  onClick={handleManualRefreshInbox}
                  className="mt-2 text-xs font-bold underline underline-offset-4"
                >
                  Coba lagi
                </button>
              </div>
            ) : null}

            {inboxLoading && conversations.length === 0 ? (
              <div role="status" className="space-y-3 p-4">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="flex items-center gap-3 rounded-xl border border-[var(--chat-border)]/60 bg-[var(--chat-bg)] p-3"
                  >
                    <div className="h-11 w-11 rounded-full bg-[var(--chat-soft)]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-1/2 rounded bg-[var(--chat-soft)]" />
                      <div className="h-3 w-4/5 rounded bg-[var(--chat-soft)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--chat-soft)] text-[var(--chat-primary)]"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <p className="mt-3 text-sm font-bold text-[var(--chat-text)]">
                  {query
                    ? "Percakapan tidak ditemukan"
                    : activeFilter === "unread"
                      ? "Semua pesan sudah dibaca"
                      : "Belum ada percakapan"}
                </p>
                <p className="mt-1 max-w-xs text-xs text-[var(--chat-muted)]">
                  {role === "customer"
                    ? "Klik tombol Chat baru di atas atau mulai chat langsung dari kartu layanan."
                    : "Pesan masuk dari pelanggan akan tampil otomatis di sini."}
                </p>
              </div>
            ) : (
              visibleConversations.map((item) => {
                const person = peerOf(item);
                const selected = item.id === selectedId;
                const time = formatThreadTime(item.latest_message?.created_at ?? item.updated_at);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    aria-current={selected ? "true" : undefined}
                    className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                      selected
                        ? "bg-[var(--chat-soft)]"
                        : "bg-transparent hover:bg-[var(--chat-bg)]"
                    }`}
                  >
                    <AvatarBadge name={person.name} avatarUrl={person.avatar_url} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[var(--chat-text)]">
                          {person.name}
                        </p>
                        {time ? (
                          <span className="shrink-0 text-[11px] font-medium text-[var(--chat-muted)]">
                            {time}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-xs ${
                            item.unread_count > 0
                              ? "font-semibold text-[var(--chat-text)]"
                              : "text-[var(--chat-muted)]"
                          }`}
                        >
                          {item.latest_message?.body ?? "Belum ada pesan"}
                        </p>
                        {item.unread_count > 0 ? (
                          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--chat-primary)] px-1.5 text-[11px] font-bold text-white">
                            {item.unread_count}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right pane: Active Chat Room */}
        <div
          className={`flex min-h-0 flex-col bg-[var(--chat-bg)] ${
            selectedId ? "flex" : "hidden lg:flex"
          }`}
        >
          {!activeConversation || !activePeer ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--chat-border)] bg-[var(--chat-soft)] text-[var(--chat-primary)]">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  <path d="M8 10h8M8 14h5" />
                </svg>
              </div>
              <h2 className="font-display mt-4 text-xl font-bold text-[var(--chat-text)]">
                Pilih percakapan untuk mulai mengobrol
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[var(--chat-muted)]">
                {role === "customer"
                  ? "Diskusikan jadwal, permintaan khusus, atau lokasi layanan langsung dengan tenant JogjaHub."
                  : "Pilih pesan pelanggan di sebelah kiri untuk membalas pertanyaan dengan cepat."}
              </p>
              {role === "customer" ? (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--chat-primary)] px-5 text-sm font-bold text-white transition-opacity hover:opacity-90"
                >
                  Pilih tenant untuk chat
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-[var(--chat-border)] bg-[var(--chat-surface)] px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Kembali ke daftar percakapan"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--chat-border)] text-[var(--chat-text)] hover:bg-[var(--chat-soft)] lg:hidden"
                  >
                    <span aria-hidden="true">←</span>
                  </button>
                  <AvatarBadge name={activePeer.name} avatarUrl={activePeer.avatar_url} size="sm" />
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-base font-bold text-[var(--chat-text)]">
                      {activePeer.name}
                    </h2>
                    <p className="truncate text-xs text-[var(--chat-muted)]">
                      {role === "customer"
                        ? activeConversation.tenant.categories?.join(" · ") || "Tenant JogjaHub"
                        : "Pelanggan JogjaHub"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchMessages(activeConversation.id, 1, false, false)}
                  disabled={messagesLoading}
                  className="inline-flex min-h-9 items-center rounded-full border border-[var(--chat-border)] bg-[var(--chat-bg)] px-3 text-xs font-semibold text-[var(--chat-text)] hover:bg-[var(--chat-soft)] disabled:opacity-55"
                >
                  Segarkan
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6">
                {page < lastPage ? (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={loadingOlder}
                      onClick={() => void handleLoadOlder()}
                      className="min-h-9 rounded-full border border-[var(--chat-border)] bg-[var(--chat-surface)] px-4 text-xs font-semibold text-[var(--chat-primary)] hover:bg-[var(--chat-soft)] disabled:opacity-55"
                    >
                      {loadingOlder ? "Memuat pesan lama..." : "Muat pesan sebelumnya"}
                    </button>
                  </div>
                ) : null}

                {messagesError ? (
                  <div role="alert" className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
                    {messagesError}
                  </div>
                ) : null}

                {messagesLoading ? (
                  <p role="status" className="py-10 text-center text-sm text-[var(--chat-muted)]">
                    Memuat riwayat pesan...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[var(--chat-muted)]">
                    Belum ada pesan di percakapan ini. Tulis pesan pertama di bawah.
                  </p>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.is_mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl border px-4 py-2.5 sm:max-w-[70%] ${
                          message.is_mine
                            ? "rounded-br-sm border-[var(--chat-border)] bg-[var(--chat-soft)] text-[var(--chat-text)]"
                            : "rounded-bl-sm border-[var(--chat-border)] bg-white text-[var(--chat-text)]"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          {message.body}
                        </p>
                        <p className="mt-1.5 text-right text-[11px] text-[var(--chat-muted)]">
                          {formatBubbleTime(message.created_at)}
                          {message.is_mine
                            ? message.read_at
                              ? " · Dibaca"
                              : " · Terkirim"
                            : ""}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleComposerSubmit}
                className="border-t border-[var(--chat-border)] bg-[var(--chat-surface)] p-3 sm:p-4"
              >
                {sendError ? (
                  <p role="alert" className="mb-2 text-xs font-semibold text-[#B91C1C]">
                    {sendError}
                  </p>
                ) : null}
                <div className="flex items-end gap-2.5">
                  <label htmlFor="chat-message-input" className="sr-only">
                    Tulis pesan
                  </label>
                  <textarea
                    id="chat-message-input"
                    rows={1}
                    maxLength={2000}
                    disabled={sending}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder="Tulis pesan... (Enter untuk kirim, Shift+Enter baris baru)"
                    className="min-h-11 max-h-32 flex-1 resize-none rounded-2xl border border-[var(--chat-border)] bg-[var(--chat-bg)] px-4 py-2.5 text-sm text-[var(--chat-text)] placeholder:text-[var(--chat-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-[var(--chat-primary)] px-5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {sending ? "Mengirim..." : "Kirim"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
