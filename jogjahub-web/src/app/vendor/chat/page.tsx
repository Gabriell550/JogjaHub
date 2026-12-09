import { ChatWorkspace } from "@/src/components/chat/ChatWorkspace";

type VendorChatPageProps = {
  searchParams: Promise<{ conversation?: string }>;
};

export default async function VendorChatPage({ searchParams }: VendorChatPageProps) {
  const { conversation } = await searchParams;
  const parsedId = conversation && /^\d+$/.test(conversation) ? Number(conversation) : null;

  return <ChatWorkspace role="tenant" initialConversationId={parsedId} />;
}
