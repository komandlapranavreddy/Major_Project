import { Link, NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { FileUp, Menu, House, LayoutDashboard, ScrollText, BriefcaseBusiness, FileText, ArrowLeftRight, FolderOpen, History, BarChart3, FlaskConical } from 'lucide-react';
import { Logo } from '@/components/landing/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { localDocumentAccessAvailable, localNdaReviewAvailable } from '@/lib/ndaReview';

export function ProductNav() {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const insetWorkspace = () => {
      document.body.style.paddingLeft = expanded && desktop.matches ? '192px' : '56px';
    };
    insetWorkspace();
    desktop.addEventListener('change', insetWorkspace);
    return () => {
      desktop.removeEventListener('change', insetWorkspace);
      document.body.style.paddingLeft = '';
    };
  }, [expanded]);
  const local = localDocumentAccessAvailable();
  const nda = localNdaReviewAvailable();
  const links = [
    { to: '/', label: 'Home', icon: House },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/review/terms', label: 'Terms', icon: ScrollText },
    { to: '/review/offer', label: 'Offer letters', icon: BriefcaseBusiness },
    { to: '/review/freelance', label: 'Freelance', icon: FileText },
    { to: '/compare', label: 'Compare', icon: ArrowLeftRight },
    ...(nda ? [{ to: '/reviews', label: 'My reviews', icon: FolderOpen }] : []),
    ...(local ? [{ to: '/history', label: 'History', icon: History }, { to: '/analytics', label: 'Analytics', icon: BarChart3 }] : []),
    { to: '/research', label: 'Research', icon: FlaskConical },
  ];
  return (
    <>
    <aside className={`glass-strong fixed inset-y-0 left-0 z-40 flex flex-col overflow-y-auto border-y-0 border-l-0 ${expanded ? 'w-48 shadow-xl md:shadow-none' : 'w-14'}`}>
      <button type="button" aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'} aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="m-2 flex h-10 items-center gap-3 rounded-lg px-2.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><Menu className="h-5 w-5 shrink-0" />{expanded && <span className="text-sm font-semibold">Menu</span>}</button>
      <nav aria-label="Product navigation" className="flex flex-col gap-1 px-2">
        {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} aria-label={label} title={label} className={({ isActive }) => `flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm font-medium ${isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}><Icon className="h-5 w-5 shrink-0" />{expanded && <span className="whitespace-nowrap">{label}</span>}</NavLink>)}
      </nav>
    </aside>
    <header className="glass sticky top-0 z-30 border-x-0 border-t-0">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Link to="/dashboard" aria-label="EdgeLegal dashboard"><Logo /></Link>
        <div className="flex items-center gap-3">
          <Link to="/" className="hidden rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex">Home</Link>
          <ThemeToggle />
          <Link to={nda ? '/review/nda' : '/review/offer'} aria-label="Upload document" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-brand px-3 text-sm font-semibold text-white sm:px-4">
            <FileUp aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="max-[359px]:hidden sm:hidden">Upload</span>
            <span className="hidden sm:inline">Upload document</span>
          </Link>
        </div>
      </div>
    </header>
    </>
  );
}
