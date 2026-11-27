export function normalizePhone(raw: string): string {
  const arabicDigitsMap: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
  };
  const converted = raw.replace(/[٠-٩]/g, (digit) => arabicDigitsMap[digit] || digit);
  const digitsOnly = converted.replace(/[^0-9]/g, '');
  if (digitsOnly.startsWith('213') && digitsOnly.length >= 12) {
    return `0${digitsOnly.slice(3)}`;
  }
  return digitsOnly;
}

export function isValidAlgerianPhone(raw: string): boolean {
  const normalized = normalizePhone(raw);
  return normalized.length >= 9 && normalized.length <= 15;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `RYN-${yy}${mm}${dd}-${suffix}`;
}

export function generateDocId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export async function computeTrackingKey(orderNumber: string, phone: string): Promise<string> {
  const cleanOrder = orderNumber.trim().toUpperCase();
  const cleanPhone = normalizePhone(phone);
  const input = `${cleanOrder}::${cleanPhone}`;
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function formatDzd(amount: number): string {
  return `${new Intl.NumberFormat('fr-DZ', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))} دج`;
}

export function formatArabicDateTime(date: Date | null): string {
  if (!date) return 'الآن';
  return new Intl.DateTimeFormat('ar-DZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function isValidImageSrc(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/assets/')) return true;
  if (trimmed.startsWith('data:image/')) return trimmed.length <= 120000;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('يرجى اختيار ملف صورة صالح.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('تعذر معالجة الصورة المختارة.'));
      img.onload = () => {
        const maxWidth = 760;
        const maxHeight = 570;
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر ضغط الصورة في المتصفح.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 110000 && quality > 0.32) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > 118000) {
          reject(new Error('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
