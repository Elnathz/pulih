import {
  Bell,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  Compass,
  Flame,
  FolderKanban,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LifeBuoy,
  MessageSquareText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Wallet,
} from "lucide-react";
import type { NavIconKey } from "@/lib/navigation";

const ICON_MAP = {
  home: Home,
  book: BookOpen,
  clipboard: ClipboardCheck,
  lifebuoy: LifeBuoy,
  heart: HeartHandshake,
  dashboard: LayoutDashboard,
  flame: Flame,
  compass: Compass,
  message: MessageSquareText,
  briefcase: Briefcase,
  folder: FolderKanban,
  wallet: Wallet,
  stethoscope: Stethoscope,
  bell: Bell,
  settings: Settings,
  profile: UserRound,
  "shield-alert": ShieldAlert,
  "shield-check": ShieldCheck,
} as const;

export function NavIcon({
  iconKey,
  className = "h-4 w-4 shrink-0",
}: {
  iconKey: NavIconKey;
  className?: string;
}) {
  const Icon = ICON_MAP[iconKey];
  return <Icon className={className} aria-hidden="true" />;
}
