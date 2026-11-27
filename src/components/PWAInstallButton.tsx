import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'drawer' | 'footer';
  onActionComplete?: () => void;
}

export function PWAInstallButton({
  variant = 'navbar',
  onActionComplete,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Never show install controls once the app is already running as an installed PWA
  if (isInstalled) {
    return null;
  }

  // Only show when browser supports native install prompt (Android/Chromium) or on iOS Safari
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onActionComplete?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'navbar' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#DFBA6B] bg-[#FAF5EC] px-3 py-2 text-xs font-extrabold text-[#611624] transition-colors hover:bg-[#DFBA6B]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#611624] whitespace-nowrap shrink-0 sm:px-3.5 sm:text-sm"
          aria-label="تثبيت تطبيق Restaurant Rayen على الهاتف"
        >
          <Download className="h-4 w-4 text-[#B98C39] shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">تثبيت التطبيق</span>
          <span className="sm:hidden">تثبيت</span>
        </button>
      )}

      {variant === 'drawer' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="mt-2 flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#DFBA6B] bg-[#FAF5EC] px-4 text-right text-sm font-extrabold text-[#611624] transition-colors hover:bg-[#DFBA6B]/20"
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-[#B98C39] shrink-0" aria-hidden="true" />
            <span>تثبيت تطبيق Restaurant Rayen</span>
          </span>
          <Download className="h-4 w-4 text-[#611624] shrink-0" aria-hidden="true" />
        </button>
      )}

      {variant === 'footer' && (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#B98C39]/35 bg-[#2A1916] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="أيقونة تطبيق Restaurant Rayen"
              className="h-11 w-11 rounded-xl border border-[#B98C39]/60 object-cover shrink-0"
            />
            <div>
              <p className="font-display text-sm font-extrabold text-white">
                ثبّت تطبيق Restaurant Rayen على هاتفك
              </p>
              <p className="mt-0.5 text-xs text-[#CFC2B4]">
                وصول أسرع لقائمة الطعام والطلب المباشر وتتبع التوصيل مباشرة من الشاشة الرئيسية.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#B98C39] px-5 py-2.5 text-xs font-extrabold text-[#241614] transition-colors hover:bg-[#DFBA6B] whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>تثبيت التطبيق</span>
          </button>
        </div>
      )}

      {/* Guided iOS Safari Install Modal */}
      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 text-right shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="شعار تطبيق Restaurant Rayen"
                  className="h-12 w-12 rounded-xl border border-[#DFBA6B] object-cover shrink-0"
                />
                <div>
                  <h3
                    id="ios-install-title"
                    className="font-display text-base font-black text-[#241614]"
                  >
                    تثبيت تطبيق Restaurant Rayen
                  </h3>
                  <p className="text-xs font-bold text-[#8A6728]">على هواتف iPhone و iPad</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="إغلاق"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#5A4B45] hover:border-[#611624] hover:text-[#611624]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#3A2B27]">
              <li className="flex items-start gap-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#611624] font-display text-xs font-black text-white">
                  1
                </span>
                <span>
                  اضغط على زر <strong>المشاركة</strong>{' '}
                  <Share className="mx-0.5 inline h-4 w-4 text-[#611624]" aria-hidden="true" /> في
                  شريط متصفح Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#611624] font-display text-xs font-black text-white">
                  2
                </span>
                <span>
                  مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#611624] font-display text-xs font-black text-white">
                  3
                </span>
                <span>
                  اضغط <strong>إضافة (Add)</strong> ليظهر تطبيق Restaurant Rayen مباشرة على شاشة
                  هاتفك.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#611624] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
            >
              حسناً، فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
