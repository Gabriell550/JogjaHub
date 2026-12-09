"use client";

import { useEffect, useState } from "react";
import { chatApi, type ChatRole } from "@/src/lib/chatApi";

export const CHAT_UPDATED_EVENT = "jogjahub-chat-updated";

export function notifyChatUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHAT_UPDATED_EVENT));
  }
}

export function useUnreadChatCount(role: ChatRole, enabled = true) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let inFlight = false;

    async function refresh() {
      if (inFlight || document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        const response = await chatApi.list(role);
        if (!active) return;
        const total = (response.data ?? []).reduce(
          (sum, item) => sum + (item.unread_count ?? 0),
          0,
        );
        setUnreadCount(total);
      } catch {
        // Keep last known count quietly when API is unavailable.
      } finally {
        inFlight = false;
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const handleCustomUpdate = () => {
      void refresh();
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), 20_000);
    window.addEventListener(CHAT_UPDATED_EVENT, handleCustomUpdate);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener(CHAT_UPDATED_EVENT, handleCustomUpdate);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [role, enabled]);

  return enabled ? unreadCount : 0;
}
