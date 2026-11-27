import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { RESTAURANT_REAL_ASSETS } from '../types/restaurant';
import { PWAInstallButton } from './PWAInstallButton';

export type AppView = 'home' | 'menu' | 'track' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
  isAdmin: boolean;
}

const PUBLIC_NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'menu', label: 'قائمة الطعام' },
  { id: 'track', label: 'تتبع طلبي' },
];

export function Navbar({ activeView, onNavigate, cartCount, onOpenCart, isAdmin }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = isAdmin
    ? [...PUBLIC_NAV_ITEMS, { id: 'admin', label: 'لوحة التحكم' }]
    : PUBLIC_NAV_ITEMS;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavClick = (view: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DACB] bg-[#FFFDF9]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Brand lockup (single line) */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 text-right focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#611624] whitespace-nowrap shrink-0"
        >
          <img
            src={RESTAURANT_REAL_ASSETS.logo}
            alt="شعار مطعم ريان"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-full border border-[#DFBA6B] object-cover shrink-0"
          />
          <span className="font-display text-lg font-black tracking-tight text-[#241614] sm:text-xl">
            مطعم <span className="text-[#611624]">ريان</span>
          </span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-7 text-[15px] font-bold"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#611624] whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#611624] after:absolute after:bottom-0 after:right-0 after:h-[2px] after:w-full after:bg-[#B98C39]'
                    : 'text-[#5A4B45] hover:text-[#611624]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: In-app PWA install prompt (when installable) + Cart + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="navbar" />
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-4 py-2 text-sm font-bold text-[#FFFDF9] transition-colors duration-200 hover:bg-[#450D17] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#611624] whitespace-nowrap shrink-0 sm:px-5"
          >
            <ShoppingBag className="h-4 w-4 text-[#DFBA6B] shrink-0" aria-hidden="true" />
            <span>السلة</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[#DFBA6B] px-1.5 font-display text-xs font-black text-[#241614] tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DACB] bg-white text-[#241614] transition-colors hover:border-[#611624] hover:text-[#611624] lg:hidden shrink-0"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#E5DACB] bg-[#FFFDF9] px-4 pb-5 pt-3 shadow-lg lg:hidden"
        >
          <nav aria-label="قائمة الهاتف" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-right text-base font-bold transition-colors ${
                    isActive
                      ? 'bg-[#F6EFE6] text-[#611624]'
                      : 'text-[#3A2B27] hover:bg-[#FAF6F0] hover:text-[#611624]'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
            <PWAInstallButton
              variant="drawer"
              onActionComplete={() => setMobileMenuOpen(false)}
            />
          </nav>
        </div>
      )}
    </header>
  );
}
