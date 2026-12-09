import { apiGet, apiPatch, apiPost, type Page, type Resource } from "@/src/lib/api";
import type { ServiceTenant } from "@/src/types/service";

export type ChatRole = "customer" | "tenant";

export interface ChatParticipant {
  id: number;
  name: string;
  avatar_url?: string | null;
}

export interface ChatConversation {
  id: number;
  customer: ChatParticipant;
  tenant: ChatParticipant & { categories?: string[] };
  latest_message?: {
    body: string;
    created_at: string;
  } | null;
  unread_count: number;
  updated_at?: string;
}

export interface ChatMessage {
  id: number;
  conversation_id?: number;
  sender_id?: number;
  body: string;
  is_mine: boolean;
  read_at?: string | null;
  created_at: string;
}

export interface ChatMessagesResponse {
  success?: boolean;
  data: ChatMessage[];
  last_page: number;
}

const threadBase = (role: ChatRole, id: number | string) =>
  `/${role}/conversations/${encodeURIComponent(String(id))}`;

export const chatApi = {
  list(role: ChatRole, signal?: AbortSignal) {
    return apiGet<Resource<ChatConversation[]>>(`/${role}/conversations`, signal);
  },

  startWithTenant(tenantUuid: string) {
    return apiPost<Resource<ChatConversation>>("/customer/conversations", {
      tenant_uuid: tenantUuid,
    });
  },

  messages(role: ChatRole, id: number | string, page = 1, signal?: AbortSignal) {
    return apiGet<ChatMessagesResponse>(`${threadBase(role, id)}/messages?page=${page}`, signal);
  },

  send(role: ChatRole, id: number | string, body: string) {
    return apiPost<Resource<ChatMessage>>(`${threadBase(role, id)}/messages`, { body });
  },

  markRead(role: ChatRole, id: number | string) {
    return apiPatch<{ success?: boolean; message?: string }>(`${threadBase(role, id)}/read`, {});
  },

  listTenants(query = "", signal?: AbortSignal) {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    const suffix = params.toString() ? `?${params.toString()}` : "";
    return apiGet<Page<ServiceTenant>>(`/tenants${suffix}`, signal);
  },
};
