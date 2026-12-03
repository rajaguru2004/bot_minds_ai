"use client";
/** Top-bar links; the current section is marked for sighted and screen-reader users. */
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/apply", label: "Apply" },
  { href: "/underwriter", label: "Underwriter" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <div className="flex items-center gap-1 text-sm">
      {LINKS.map((l) => {
        const current = path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current ? "page" : undefined}
            className={`rounded-md px-3 py-2 hover:bg-desk-raised ${current ? "font-semibold underline decoration-2 underline-offset-8" : ""}`}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}
