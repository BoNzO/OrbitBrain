"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const ITEMS: NavItem[] = [
  {
    href: "/solar-system",
    label: "Universo",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 3l8 5v13H4V8z" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    href: "/surface",
    label: "Intents",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          rx="4"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path d="M8.5 12.5l2 2 5-5" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    href: "/essenza",
    label: "Cerca",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path
          d="M21 21l-4.3-4.3"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    href: "/import",
    label: "Profilo",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle
          cx="12"
          cy="8"
          r="3.4"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M5 20c1.6-4 5-6 7-6s5.4 2 7 6"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>
    ),
  },
];

export function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  if (["/coldstart"].some((p) => pathname.startsWith(p))) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-3">
      <nav className="flex items-center justify-around bg-elevated border border-line-soft rounded-full px-2.5 py-3">
        {/* First 2 items */}
        {ITEMS.slice(0, 2).map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 text-[11px] cursor-pointer transition-colors duration-200
                ${isActive ? "text-violet-mid" : "text-ink-mid hover:text-ink-hi"}`}
            >
              {item.icon}
              {item.label}
              {isActive && (
                <div className="w-4 h-0.5 bg-violet-mid rounded-full mt-0.5" />
              )}
            </Link>
          );
        })}

        {/* FAB — central + button (context-aware) */}
        <button
          className="w-14 h-14 rounded-full bg-gradient-to-b from-[#7C6EF2] to-[#5849DA]
            flex items-center justify-center text-white
            shadow-[0_10px_24px_-6px_rgba(108,93,232,0.8)] -mt-5 cursor-pointer"
          onClick={() => {
            if (pathname.startsWith("/planet/")) {
              window.dispatchEvent(new CustomEvent("planet-fab-click"));
            } else {
              router.push("/capture");
            }
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 5v14M5 12h14"
              stroke="#fff"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {/* Last 2 items */}
        {ITEMS.slice(2).map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 text-[11px] cursor-pointer transition-colors duration-200
                ${isActive ? "text-violet-mid" : "text-ink-mid hover:text-ink-hi"}`}
            >
              {item.icon}
              {item.label}
              {isActive && (
                <div className="w-4 h-0.5 bg-violet-mid rounded-full mt-0.5" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
