import type { Metadata } from "next";
import { PartnerChatInbox } from "@/features/karya/partner/partner-chat-inbox";

export const metadata: Metadata = { title: "Chat Mitra | Pulih" };

export default function PartnerChatPage() {
  return <PartnerChatInbox />;
}
