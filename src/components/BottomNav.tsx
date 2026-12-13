"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

const tabs = [
  { href: "/home", label: "Home", icon: "mic" },
  { href: "/customers", label: "Customers", icon: "book" },
  { href: "/settings", label: "Settings", icon: "shop" },
] as const;

export default function BottomNav() {
  const path = usePathname();
  if (!tabs.some((t) => path.startsWith(t.href))) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-md border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
      {tabs.map((t) => {
        const active = path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-16 flex-1 flex-col items-center justify-center text-sm ${active ? "font-bold text-brand" : "text-muted"}`}
          >
            <Icon name={t.icon} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
