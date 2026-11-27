import type { Timestamp } from 'firebase/firestore';

export type OrderStatus =
  | 'received'
  | 'confirmed'
  | 'pending_processing'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Category {
  id: string;
  name: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Dish {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  hideWhenUnavailable: boolean;
  featured: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DeliveryZone {
  id: string;
  municipalityName: string;
  deliveryFee: number;
  isActive: boolean;
  estimatedMinutes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderItem {
  dishId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingKey: string;
  customerName: string;
  customerPhone: string;
  normalizedPhone: string;
  municipalityId: string;
  municipalityName: string;
  address: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  adminNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderTracking {
  id: string;
  orderId: string;
  orderNumber: string;
  municipalityName: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  statusNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RestaurantSettings {
  isDeliveryOpen: boolean;
  openingHours: string;
  phonePrimary: string;
  phoneWhatsapp: string;
  announcement: string;
  galleryImages: string[];
  updatedAt?: Timestamp | null;
}

export interface Testimonial {
  id: string;
  customerName: string;
  customerArea: string;
  dishOrdered: string;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CartItem {
  dish: Dish;
  quantity: number;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    shortDescription: string;
    stepIndex: number;
    toneClass: string;
  }
> = {
  received: {
    label: 'تم استلام الطلب',
    shortDescription: 'وصل طلبك إلى مطعم ريان وبانتظار المراجعة.',
    stepIndex: 0,
    toneClass: 'text-[#8A5A12] bg-[#FEF6E7] border-[#F0D59E]',
  },
  confirmed: {
    label: 'تم التأكيد',
    shortDescription: 'تمت مراجعة توفر الأطباق وتأكيد طلبك بنجاح.',
    stepIndex: 1,
    toneClass: 'text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]',
  },
  pending_processing: {
    label: 'في انتظار المعالجة',
    shortDescription: 'طلبك في الطابور وسيبدأ المطبخ بتحضيره قريباً.',
    stepIndex: 2,
    toneClass: 'text-[#6D28D9] bg-[#F5F3FF] border-[#DDD6FE]',
  },
  preparing: {
    label: 'قيد التحضير',
    shortDescription: 'فريق المطبخ يحضّر أطباقك طازجة وساخنة الآن.',
    stepIndex: 3,
    toneClass: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
  },
  shipped: {
    label: 'تم الشحن',
    shortDescription: 'الموصّل في طريقه إلى عنوانك الآن.',
    stepIndex: 4,
    toneClass: 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4]',
  },
  delivered: {
    label: 'تم التسليم',
    shortDescription: 'تم تسليم الطلب بنجاح. بالصحة والعافية!',
    stepIndex: 5,
    toneClass: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
  },
  cancelled: {
    label: 'ملغي',
    shortDescription: 'تم إلغاء هذا الطلب من طرف إدارة المطعم.',
    stepIndex: -1,
    toneClass: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
  },
};

export const ORDER_PROGRESS_STEPS: OrderStatus[] = [
  'received',
  'confirmed',
  'pending_processing',
  'preparing',
  'shipped',
  'delivered',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'received',
  'confirmed',
  'pending_processing',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
];

export const ANNABA_MUNICIPALITIES = [
  'سيدي إبراهيم',
  'عنابة',
  'البوني',
  'الحجار',
  'برحال',
  'الشرفة',
  'العلمة',
  'سرايدي',
  'شطايبي',
  'تريعات',
  'عين الباردة',
  'واد العنب',
] as const;

/**
 * Real uploaded assets provided directly by the Restaurant Rayan owner.
 * No AI-generated or stock images are used anywhere in the application.
 */
export const RESTAURANT_REAL_ASSETS = {
  logo: '/assets/aistudio/1795797706269_603fdd00.jpg',
  storefront: '/assets/aistudio/1795797830695_ba2dce86.jpg',
  deliveryPoster: '/assets/aistudio/1795797805618_021edcca.jpg',
  uploadedLibrary: [
    {
      label: 'واجهة مطعم ريان',
      url: '/assets/aistudio/1795797830695_ba2dce86.jpg',
    },
    {
      label: 'صورة شربة مطعم ريان',
      url: '/assets/aistudio/1795797781283_6f2e338d.jpg',
    },
    {
      label: 'صورة دجاج محمّر مع بيري',
      url: '/assets/aistudio/1795797777515_9fdef045.jpg',
    },
    {
      label: 'صورة مقرونة باللحم المفروم',
      url: '/assets/aistudio/1795797759001_234f8125.jpg',
    },
    {
      label: 'صورة أرز أصفر بالدجاج والزيتون',
      url: '/assets/aistudio/1795797731432_75af5c50.jpg',
    },
    {
      label: 'إعلان خدمة التوصيل',
      url: '/assets/aistudio/1795797805618_021edcca.jpg',
    },
  ],
};

export const DEFAULT_RESTAURANT_SETTINGS: RestaurantSettings = {
  isDeliveryOpen: true,
  openingHours: '',
  phonePrimary: '',
  phoneWhatsapp: '',
  announcement: '',
  galleryImages: [
    RESTAURANT_REAL_ASSETS.storefront,
    '/assets/aistudio/1795797781283_6f2e338d.jpg',
    '/assets/aistudio/1795797777515_9fdef045.jpg',
    '/assets/aistudio/1795797759001_234f8125.jpg',
    '/assets/aistudio/1795797731432_75af5c50.jpg',
  ],
  updatedAt: null,
};
