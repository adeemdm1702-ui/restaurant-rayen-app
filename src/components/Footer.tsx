import { useRef } from 'react';
import { Clock, MapPin, Phone } from 'lucide-react';
import { RESTAURANT_REAL_ASSETS, type RestaurantSettings } from '../types/restaurant';
import type { AppView } from './Navbar';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  settings: RestaurantSettings;
  onNavigate: (view: AppView) => void;
  isAdmin: boolean;
}

export function Footer({ settings, onNavigate, isAdmin }: FooterProps) {
  const tapCountRef = useRef(0);
  const lastTapAtRef = useRef(0);

  const handleSecretAdminTap = () => {
    const now = Date.now();
    if (now - lastTapAtRef.current > 2000) {
      tapCountRef.current = 1;
    } else {
      tapCountRef.current += 1;
    }
    lastTapAtRef.current = now;
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      onNavigate('admin');
    }
  };

  return (
    <footer className="border-t border-[#E5DACB] bg-[#1D1110] py-12 text-[#E8DDD0]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={RESTAURANT_REAL_ASSETS.logo}
                alt="شعار مطعم ريان"
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full border border-[#B98C39] object-cover shrink-0"
              />
              <div>
                <p className="font-display text-lg font-black text-white">مطعم ريان</p>
                <p className="text-xs font-bold text-[#DFBA6B]" dir="ltr">
                  Restaurant Rayen
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#CFC2B4]">
              أكل بنين... كيما توكل في دارك. أطباق يومية محضّرة بعناية مع خدمة توصيل منظمة إلى
              بلديات ولاية عنابة.
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-extrabold text-[#DFBA6B]">روابط سريعة</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-[#E8DDD0] transition-colors hover:text-[#DFBA6B]"
                >
                  الرئيسية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="text-[#E8DDD0] transition-colors hover:text-[#DFBA6B]"
                >
                  قائمة الطعام
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="text-[#E8DDD0] transition-colors hover:text-[#DFBA6B]"
                >
                  تتبع طلبي
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="text-[#DFBA6B] transition-colors hover:text-white"
                  >
                    لوحة تحكم المدير
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Location & Admin-Configured Contact Info */}
          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-extrabold text-[#DFBA6B]">الموقع والتواصل</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#CFC2B4]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DFBA6B]" aria-hidden="true" />
                <span>سيدي إبراهيم، ولاية عنابة، الجزائر</span>
              </li>

              {settings.openingHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#DFBA6B]" aria-hidden="true" />
                  <span>{settings.openingHours}</span>
                </li>
              )}

              {settings.phonePrimary && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#DFBA6B]" aria-hidden="true" />
                  <a
                    href={`tel:${settings.phonePrimary.replace(/\s+/g, '')}`}
                    dir="ltr"
                    className="font-bold text-white hover:text-[#DFBA6B] tabular-nums"
                  >
                    {settings.phonePrimary}
                  </a>
                </li>
              )}

              {settings.phoneWhatsapp && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#DFBA6B]" aria-hidden="true" />
                  <span className="text-xs text-[#CFC2B4]">واتساب:</span>
                  <span dir="ltr" className="font-bold text-white tabular-nums">
                    {settings.phoneWhatsapp}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <PWAInstallButton variant="footer" />

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-[#A89A8D] sm:flex-row sm:items-center sm:justify-between">
          <p onClick={handleSecretAdminTap} className="select-none">
            © {new Date().getFullYear()} مطعم ريان – Restaurant Rayen. جميع الحقوق محفوظة.
          </p>
          <p>سيدي إبراهيم – عنابة، الجزائر</p>
        </div>
      </div>
    </footer>
  );
}
