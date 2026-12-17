"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navigation() {
  const pathname = usePathname();
  return (
    <header className={`site-header${pathname === "/" ? "" : " site-header-inner"}`}>
      {pathname === "/" && <Link href="/" className="wordmark">kritin rane</Link>}
      <nav aria-label="Main navigation">
        {[["/", "home"], ["/projects", "projects"], ["/blog", "blog"], ["/cheffing", "cheffing"], ["/guestbook", "guestbook"]].map(([href, label]) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          return <Link key={href} href={href} className={active ? "active" : ""} aria-current={pathname === href ? "page" : undefined}>{label}</Link>;
        })}
      </nav>
    </header>
  );
}
