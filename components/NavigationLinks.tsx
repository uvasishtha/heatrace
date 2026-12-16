"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Overview" },
  { href: "/deployments", label: "Deployments" },
  { href: "/services", label: "Services" },
  { href: "/regressions", label: "Regressions" },
];

export default function NavigationLinks() {
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1">
      {navItems.map((item) => {
        const isActive = pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
              isActive
                ? "border border-ember/30 bg-ember/10 text-bone"
                : "text-ash hover:bg-char-2 hover:text-bone"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
