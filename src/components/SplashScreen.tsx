import { useEffect, useState } from 'react';
import { RESTAURANT_REAL_ASSETS } from '../types/restaurant';

const SPLASH_SESSION_KEY = 'rayen_pwa_splash_shown';

export function SplashScreen() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;

    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fadeDelay = prefersReducedMotion ? 250 : 750;
    const unmountDelay = prefersReducedMotion ? 350 : 1100;

    const fadeTimer = window.setTimeout(() => setFading(true), fadeDelay);
    const hideTimer = window.setTimeout(() => setVisible(false), unmountDelay);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري فتح تطبيق مطعم ريان"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#611624] px-6 text-center transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center">
        <div className="rounded-full border-2 border-[#DFBA6B] p-1.5 shadow-2xl">
          <img
            src={RESTAURANT_REAL_ASSETS.logo}
            alt="شعار مطعم ريان – Restaurant Rayen"
            referrerPolicy="no-referrer"
            className="h-28 w-28 rounded-full object-cover sm:h-32 sm:w-32"
          />
        </div>

        <p className="mt-6 font-display text-3xl font-black tracking-tight text-[#FFFDF9]">
          مطعم ريان
        </p>
        <p className="mt-1 text-sm font-bold tracking-widest text-[#DFBA6B]" dir="ltr">
          RESTAURANT RAYEN
        </p>
        <p className="mt-4 text-sm font-medium text-[#F6E9D8]">
          أكل بنين... كيما توكل في دارك
        </p>
        <p className="mt-2 text-xs text-[#DFBA6B]/85">سيدي إبراهيم – عنابة</p>
      </div>
    </div>
  );
}
