"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "../components/ui/button";
import { usePathname, useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

type NavbarProps = {
  simpleBrand?: boolean;
  spacious?: boolean;
};

const navItems = [
  { name: "Home", href: "/" },
  { name: "Websites", href: "/website-development" },
  { name: "Industries", href: "/industries" },
  { name: "Services", href: "/services" },
  { name: "About", href: "/about" },
  { name: "Blog", href: "/blog" },
];

export function Navbar({ simpleBrand = true }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useGSAP(
    () => {
      if (!isOpen) return;
      const menu = navRef.current?.querySelector<HTMLElement>("[data-mobile-menu]");
      if (!menu) return;
      gsap.fromTo(
        menu,
        { autoAlpha: 0, y: -8 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.28,
          ease: "power3.out",
          clearProps: "transform,visibility",
        }
      );
    },
    { scope: navRef, dependencies: [isOpen], revertOnUpdate: true }
  );

  const revealNavbar = useCallback(() => {
    setIsVisible(true);
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 2600);
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      revealNavbar();
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setIsScrolled(window.scrollY > 12);

        if (pathname === "/") {
          const sections = ["work", "testimonials", "contact"];
          const scrollPosition = window.scrollY + 100;

          for (const section of sections) {
            const element = document.getElementById(section);
            if (element) {
              const { offsetTop, offsetHeight } = element;
              if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
                setActiveSection(`#${section}`);
                ticking = false;
                return;
              }
            }
          }

          if (window.scrollY < 100) {
            setActiveSection("/");
          }
        }
        ticking = false;
      });
    };

    const handleActivity = () => {
      revealNavbar();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("mousemove", handleActivity, { passive: true });
    window.addEventListener("touchstart", handleActivity, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleActivity);
      window.removeEventListener("touchstart", handleActivity);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, [pathname, revealNavbar]);

  useEffect(() => {
    if (pathname !== "/") {
      setActiveSection(pathname);
    } else {
      setActiveSection("/");
    }
  }, [pathname]);

  const scrollToSection = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      e.preventDefault();
      const isHomePage = pathname === "/";

      if (href === "/") {
        if (isHomePage) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          router.push("/");
        }
      } else if (href.startsWith("#")) {
        if (isHomePage) {
          const element = document.querySelector(href);
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        } else {
          router.push(`/${href}`);
        }
      } else {
        router.push(href);
      }
      setIsOpen(false);
    },
    [pathname, router]
  );

  const isActive = (href: string) => {
    if (href === "/services") {
      return pathname.startsWith("/services") || pathname === "/salesforce-development";
    }
    if (href === "/website-development") {
      return (
        pathname === "/website-development" ||
        pathname.endsWith("-website-development") ||
        pathname === "/web-application-development"
      );
    }
    if (pathname === "/" && href.startsWith("#")) {
      return activeSection === href;
    }
    return pathname === href || activeSection === href;
  };

  const showNav = isVisible || isHovered || isOpen;

  return (
    <>
      {/* Top-edge hover sensor */}
      <div
        aria-hidden="true"
        onMouseEnter={revealNavbar}
        className="fixed top-0 left-0 right-0 h-3 z-40"
      />

      <header
        ref={navRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          revealNavbar();
        }}
        onFocus={() => setIsHovered(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsHovered(false);
            revealNavbar();
          }
        }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          showNav
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`border-b backdrop-blur-md transition-all duration-300 ${
            isScrolled
              ? "border-slate-200/85 bg-white/95 shadow-[0_6px_28px_-10px_rgba(15,23,42,0.09)]"
              : "border-slate-100 bg-white/95"
          }`}
        >
          <nav aria-label="Primary Navigation" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-[76px] items-center justify-between gap-8">
              {/* Brand Wordmark */}
              <Link
                href="/"
                aria-label="IgniteX Home"
                className="group flex shrink-0 items-center"
                style={{ fontFamily: "Poppins, sans-serif" }}
              >
                <span className="relative flex items-end text-[28px] font-black leading-none tracking-[-0.05em] text-slate-950 sm:text-[30px]">
                  <span className={simpleBrand ? "text-slate-950" : "text-red-600"}>Ignite</span>
                  <span className="relative ml-0.5 text-[31px] sm:text-[33px]">
                    <span className="text-slate-950">X</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 text-red-600 transition-colors duration-300 group-hover:text-red-500"
                      style={{
                        clipPath: "polygon(0 0, 52% 0, 52% 100%, 0 100%)",
                        WebkitClipPath: "polygon(0 0, 52% 0, 52% 100%, 0 100%)",
                      }}
                    >
                      X
                    </span>
                  </span>
                </span>
              </Link>

              {/* Clean Text Navigation Links */}
              <div className="hidden md:flex items-center gap-7 lg:gap-8">
                {navItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={(e) => scrollToSection(e, item.href)}
                      className={`relative py-2 text-[14px] transition-colors duration-200 cursor-pointer ${
                        active ? "font-semibold text-slate-950" : "font-medium text-slate-600 hover:text-slate-950"
                      }`}
                    >
                      {item.name}
                      {active && (
                        <motion.span
                          layoutId="nav-active-underline"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-red-600"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Single Clean Primary CTA + Mobile Trigger */}
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href="/contact?type=web_dev"
                  className="hidden md:inline-flex h-10 items-center gap-2 rounded-lg bg-red-600 px-5 text-[13.5px] font-semibold text-white transition-all duration-200 hover:bg-red-700"
                >
                  Let&apos;s Connect
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                </Link>

                <div className="md:hidden">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label="Toggle menu"
                    className="h-10 w-10 rounded-lg text-slate-700 hover:bg-slate-100"
                  >
                    {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                  </Button>
                </div>
              </div>
            </div>
          </nav>

          {/* Clean Mobile Drawer */}
          {isOpen && (
            <div data-mobile-menu className="md:hidden border-t border-slate-100 bg-white px-4 pb-5 pt-3">
              <div className="space-y-1">
                {navItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={(e) => {
                        scrollToSection(e, item.href);
                        setIsOpen(false);
                      }}
                      className={`block rounded-lg px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                        active
                          ? "bg-red-50 font-semibold text-red-600"
                          : "font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                      }`}
                    >
                      {item.name}
                    </Link>
                  );
                })}
              </div>
              <Link
                href="/contact?type=web_dev"
                onClick={() => setIsOpen(false)}
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                Let&apos;s Connect
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
