import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetClose } from "@/components/ui/sheet";
import { Logo } from "@/components/landing/logo";
import { localNdaReviewAvailable } from "@/lib/ndaReview";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Tech", href: "#tech" },
];

const REVIEW_LINKS = [
  { label: "Terms reader", href: "/review/terms" },
  { label: "Offer letters", href: "/review/offer" },
  { label: "Freelance agreements", href: "/review/freelance" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4"
    >
      <nav
        className={`floating-nav mt-4 flex w-full max-w-5xl items-center justify-between gap-6 rounded-full px-5 transition-all duration-300 ${
          scrolled ? "h-14 shadow-lg shadow-black/5" : "h-16"
        }`}
      >
        <Link to="/">
          <Logo />
        </Link>

        <div className="hidden items-center gap-2 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/20 hover:text-foreground dark:hover:bg-white/10"
            >
              {link.label}
            </a>
          ))}
          <Link to="/dashboard" className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/20 hover:text-foreground dark:hover:bg-white/10">Dashboard</Link>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          <Button asChild size="sm">
            <Link to={localNdaReviewAvailable() ? "/review/nda" : "/review/offer"}>Upload document</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetTitle className="p-6 pb-2">Menu</SheetTitle>
              <div className="flex flex-col gap-1 px-4">
                {NAV_LINKS.map((link) => (
                  <SheetClose asChild key={link.href}>
                    <a
                      href={link.href}
                      className="rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5"
                    >
                      {link.label}
                    </a>
                  </SheetClose>
                ))}
                {REVIEW_LINKS.map(({ label, href }) => (
                  <SheetClose asChild key={href}>
                    <Link to={href} className="rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5">
                      {label}
                    </Link>
                  </SheetClose>
                ))}
                {localNdaReviewAvailable() && (
                  <SheetClose asChild>
                    <Link to="/reviews" className="rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5">
                      My reviews
                    </Link>
                  </SheetClose>
                )}
                <SheetClose asChild>
                  <Link
                    to={localNdaReviewAvailable() ? "/review/nda" : "/review/offer"}
                    className="mt-2 rounded-xl bg-gradient-brand px-3 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-primary/25"
                  >
                    Upload document
                  </Link>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </motion.header>
  );
}
