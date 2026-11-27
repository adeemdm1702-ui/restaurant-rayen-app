import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineNotice() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="alert"
      className="sticky top-16 z-30 border-b border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-2.5 text-center text-xs font-bold text-[#92400E] sm:text-sm"
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
        <span>
          لا يوجد اتصال بالإنترنت حالياً — لإرسال الطلبات وتتبع حالتها الفورية يرجى إعادة الاتصال
          بالشبكة.
        </span>
      </div>
    </div>
  );
}
