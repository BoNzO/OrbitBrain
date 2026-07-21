"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/solar-system", label: "◎", title: "Sistema Solare" },
  { href: "/capture", label: "○", title: "Cattura" },
  { href: "/surface", label: "◇", title: "Oggi" },
  { href: "/essenza", label: "∞", title: "Etere" },
  { href: "/import", label: "↑", title: "Import" },
];

export function NavBar() {
  const pathname = usePathname();
  if (["/coldstart"].some((p) => pathname.startsWith(p))) return null;
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 flex justify-around items-center
      h-16 bg-void-950/90 backdrop-blur-sm border-t border-blue-900/20 z-50"
    >
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          title={item.title}
          className={`text-2xl transition-all duration-300
            ${
              pathname.startsWith(item.href)
                ? "text-blue-300 drop-shadow-[0_0_8px_rgba(147,197,253,0.6)]"
                : "text-blue-900 hover:text-blue-700"
            }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
