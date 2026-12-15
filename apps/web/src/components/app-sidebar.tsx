"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, FileText, LayoutDashboard, LogOut, Menu, Settings, Sparkles, Target, UserRound, X } from "lucide-react";
import { useAuth } from "../lib/auth";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, coming: false },
  { href: "/candidate-profile", label: "Candidate profile", icon: UserRound, coming: false },
  { href: "/resumes", label: "My Resumes", icon: FileText, coming: false },
  { href: "/dashboard#builder", label: "Resume Builder", icon: Sparkles, coming: true },
  { href: "/dashboard#ats", label: "ATS Checker", icon: BarChart3, coming: true },
  { href: "/dashboard#job-match", label: "Job Match", icon: Target, coming: true },
  { href: "/dashboard#templates", label: "Templates", icon: FileText, coming: true },
];

export function AppSidebar() {
  const { logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  return <>
    <button aria-expanded={open} aria-label={open ? "Close navigation menu" : "Open navigation menu"} className="mobile-nav-toggle" onClick={() => setOpen((value) => !value)} type="button">
      {open ? <X size={20} /> : <Menu size={20} />}
    </button>
    {open && <button aria-label="Close navigation menu" className="sidebar-backdrop" onClick={() => setOpen(false)} type="button" />}
    <aside aria-label="Workspace navigation" className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <Link className="brand brand-sidebar" href="/" onClick={() => setOpen(false)}><span className="brand-mark">N</span><span>negu<span className="brand-accent">.ai</span></span></Link>
      <p className="side-label">WORKSPACE</p>
      <nav className="side-nav">
        {navigation.map(({ href, label, icon: Icon, coming }) => {
          const active = (label === "Candidate profile" && pathname === "/candidate-profile") || (label === "Overview" && pathname === "/dashboard") || (label === "My Resumes" && pathname.startsWith("/resumes"));
          return <Link aria-current={active ? "page" : undefined} className={`side-link ${active ? "active" : ""}`} href={href} key={label} onClick={() => setOpen(false)}>
            <Icon aria-hidden="true" size={17} strokeWidth={1.8} /><span>{label}</span>{coming && <small>SOON</small>}
          </Link>;
        })}
      </nav>
      <div className="side-bottom">
        <Link aria-current={pathname === "/profile" ? "page" : undefined} className={`side-link ${pathname === "/profile" ? "active" : ""}`} href="/profile" onClick={() => setOpen(false)}><Settings aria-hidden="true" size={17} /><span>Settings</span></Link>
        <button className="side-link side-button" onClick={() => void signOut()} type="button"><LogOut aria-hidden="true" size={17} /><span>Sign out</span></button>
        <div className="privacy-mini"><span className="privacy-dot" /> Local-first workspace</div>
      </div>
    </aside>
  </>;
}
