"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Button } from "./ui/button";

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return <header className="landing-header">
    <Link className="brand" href="/" onClick={close}><span className="brand-mark">N</span><span>negu<span className="brand-accent">.ai</span></span></Link>
    <button aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="landing-menu-button" onClick={() => setOpen((value) => !value)} type="button">{open ? <X size={20} /> : <Menu size={20} />}</button>
    <nav aria-label="Main navigation" className={`landing-nav ${open ? "landing-nav-open" : ""}`}>
      <a href="#features" onClick={close}>Features</a><a href="#how-it-works" onClick={close}>How it works</a><a href="#coming-soon" onClick={close}>Roadmap</a>
      <Link className="nav-login" href="/login" onClick={close}>Sign in</Link>
      <Button asChild size="sm"><Link href="/register" onClick={close}>Start for free <ArrowUpRight size={15} /></Link></Button>
    </nav>
  </header>;
}
