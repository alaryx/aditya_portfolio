"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Award,
  BarChart3,
  Briefcase,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  Sparkles,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { adminFetch } from "@/components/admin/api";

const NAV = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard", Icon: LayoutDashboard }, { href: "/admin/analytics", label: "Analytics", Icon: BarChart3 }] },
  {
    group: "Content",
    items: [
      { href: "/admin/projects", label: "Projects", Icon: FolderKanban },
      { href: "/admin/experience", label: "Experience", Icon: Briefcase },
      { href: "/admin/skills", label: "Skills", Icon: Sparkles },
      { href: "/admin/education", label: "Education", Icon: GraduationCap },
      { href: "/admin/certifications", label: "Certifications", Icon: Award },
      { href: "/admin/achievements", label: "Achievements", Icon: Trophy },
      { href: "/admin/leadership", label: "Leadership", Icon: Users },
    ],
  },
  {
    group: "Site",
    items: [
      { href: "/admin/messages", label: "Messages", Icon: Mail },
      { href: "/admin/media", label: "Media library", Icon: ImageIcon },
      { href: "/admin/profile", label: "Profile & resume", Icon: UserRound },
      { href: "/admin/settings", label: "Settings", Icon: Settings },
    ],
  },
];
const FLAT = NAV.flatMap((g) => g.items);

const activeItem = (pathname: string) =>
  [...FLAT].sort((a, b) => b.href.length - a.href.length).find((i) => (i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href)));

export default function AdminFrame({ user, newMessages, children }: { user: { name: string; email: string }; newMessages: number; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [jump, setJump] = useState("");
  const [lastPath, setLastPath] = useState(pathname);
  const menuRef = useRef<HTMLDivElement>(null);

  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const current = activeItem(pathname);
  const crumbs = pathname.split("/").filter(Boolean).slice(1);

  const logout = async () => {
    await adminFetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const matches = jump.trim() ? FLAT.filter((i) => i.label.toLowerCase().includes(jump.trim().toLowerCase())) : [];

  const sidebar = (
    <nav aria-label="Dashboard" className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link href="/admin" className="font-mono text-base font-medium">
          AKS<span className="text-accent">.</span> <span className="text-xs text-subtle">admin</span>
        </Link>
        <button type="button" className="grid size-8 place-items-center rounded-md lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((g) => (
          <div key={g.group} className="mb-5">
            <p className="px-3 pb-1.5 font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map(({ href, label, Icon }) => {
                const active = current?.href === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "bg-accent-soft text-foreground" : "text-muted hover:bg-surface hover:text-foreground"}`}
                    >
                      <Icon className={`size-4 ${active ? "text-accent" : ""}`} aria-hidden="true" />
                      <span className="flex-1">{label}</span>
                      {href === "/admin/messages" && newMessages > 0 ? (
                        <span className="rounded-full bg-accent px-1.5 py-0.5 font-mono text-[10px] text-white" aria-label={`${newMessages} new`}>
                          {newMessages}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border p-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface hover:text-foreground">
          <ExternalLink className="size-4" aria-hidden="true" /> View public site
        </a>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-border bg-[#0c0d13] lg:block">{sidebar}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="palette-in absolute inset-y-0 left-0 w-72 border-r border-border bg-[#0c0d13]">{sidebar}</aside>
        </div>
      ) : null}

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6">
          <button type="button" className="grid size-9 place-items-center rounded-lg border border-border lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <Menu className="size-4" aria-hidden="true" />
          </button>
          <ol className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex" aria-label="Breadcrumb">
            <li>
              <Link href="/admin" className="text-muted hover:text-foreground">
                Admin
              </Link>
            </li>
            {crumbs.map((c, i) => (
              <li key={i} className="flex min-w-0 items-center gap-1.5">
                <ChevronRight className="size-3.5 text-subtle" aria-hidden="true" />
                <span className={`truncate capitalize ${i === crumbs.length - 1 ? "text-foreground" : "text-muted"}`}>{c.length > 20 ? "…" : c.replace(/-/g, " ")}</span>
              </li>
            ))}
          </ol>

          <div className="relative ml-auto">
            <label className="relative block">
              <span className="sr-only">Jump to section</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <input
                value={jump}
                onChange={(e) => setJump(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matches[0]) {
                    router.push(matches[0].href);
                    setJump("");
                  }
                  if (e.key === "Escape") setJump("");
                }}
                placeholder="Jump to…"
                className="h-9 w-36 rounded-lg border border-border bg-surface pr-3 pl-8 text-sm focus:w-56 focus:border-accent focus:outline-none sm:w-44"
              />
            </label>
            {matches.length ? (
              <ul className="absolute top-11 right-0 w-56 overflow-hidden rounded-lg border border-border-hover bg-surface py-1 shadow-xl">
                {matches.map((m) => (
                  <li key={m.href}>
                    <Link href={m.href} onClick={() => setJump("")} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-elevated">
                      <m.Icon className="size-4 text-subtle" aria-hidden="true" /> {m.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <Link href="/admin/messages" className="relative grid size-9 place-items-center rounded-lg border border-border text-muted hover:text-foreground" aria-label={`Messages${newMessages ? ` (${newMessages} new)` : ""}`}>
            <Mail className="size-4" aria-hidden="true" />
            {newMessages ? <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-accent ring-2 ring-background" /> : null}
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="grid size-9 place-items-center rounded-full bg-accent-soft font-mono text-xs font-medium text-sky"
            >
              {user.name
                .split(/\s+/)
                .map((w) => w[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </button>
            {menuOpen ? (
              <div role="menu" className="absolute top-11 right-0 w-60 overflow-hidden rounded-lg border border-border-hover bg-surface shadow-xl">
                <div className="border-b border-border px-4 py-3">
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-subtle">{user.email}</p>
                </div>
                <Link role="menuitem" href="/admin/profile" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-elevated">
                  <UserRound className="size-4 text-subtle" aria-hidden="true" /> Profile
                </Link>
                <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-300 hover:bg-elevated">
                  <LogOut className="size-4" aria-hidden="true" /> Sign out
                </button>
              </div>
            ) : null}
          </div>
        </header>
        <main className="px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
