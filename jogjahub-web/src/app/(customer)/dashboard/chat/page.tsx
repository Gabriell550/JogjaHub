import { ChatWorkspace } from "@/src/components/chat/ChatWorkspace";

type CustomerChatPageProps = {
  searchParams: Promise<{ conversation?: string; tenant?: string }>;
};

export default async function CustomerChatPage({ searchParams }: CustomerChatPageProps) {
  const { conversation, tenant } = await searchParams;
  const parsedId = conversation && /^\d+$/.test(conversation) ? Number(conversation) : null;
  const tenantUuid = tenant && tenant.trim().length > 0 ? tenant.trim() : null;

  return (
    <div className="px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <ChatWorkspace
        role="customer"
        initialConversationId={parsedId}
        initialTenantUuid={tenantUuid}
      />
    </div>
  );
}
