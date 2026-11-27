import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  MessageSquareQuote,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Star,
  Trash2,
  Truck,
  Upload,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  googleAuthProvider,
} from '../lib/firebase';
import {
  compressImageToDataUrl,
  formatArabicDateTime,
  formatDzd,
  isValidImageSrc,
} from '../lib/orderUtils';
import {
  checkIsAdminUser,
  createCategory,
  createDeliveryZone,
  createDish,
  createTestimonial,
  removeCategory,
  removeDeliveryZone,
  removeDish,
  removeTestimonial,
  saveRestaurantSettings,
  subscribeAdminOrders,
  subscribeAdminTestimonials,
  updateCategory,
  updateDeliveryZone,
  updateDish,
  updateOrderStatus,
  updateTestimonial,
} from '../lib/restaurantService';
import {
  ALL_ORDER_STATUSES,
  ANNABA_MUNICIPALITIES,
  ORDER_STATUS_META,
  RESTAURANT_REAL_ASSETS,
  type Category,
  type DeliveryZone,
  type Dish,
  type Order,
  type OrderStatus,
  type RestaurantSettings,
  type Testimonial,
} from '../types/restaurant';
import { ResilientImage } from './ResilientImage';

export type AdminTab = 'overview' | 'orders' | 'menu' | 'delivery' | 'testimonials' | 'settings';

interface AdminDashboardProps {
  categories: Category[];
  dishes: Dish[];
  zones: DeliveryZone[];
  settings: RestaurantSettings;
  initialTab?: AdminTab;
}

export function AdminDashboard({
  categories,
  dishes,
  zones,
  settings,
  initialTab = 'overview',
}: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Order filters & notes
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<'all' | 'today' | 'week' | 'custom'>('all');
  const [customDate, setCustomDate] = useState('');
  const [orderNoteDrafts, setOrderNoteDrafts] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  // Category form state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [catActive, setCatActive] = useState(true);

  // Dish form state
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishCategoryId, setDishCategoryId] = useState('');
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishImageUrl, setDishImageUrl] = useState('');
  const [dishAvailable, setDishAvailable] = useState(true);
  const [dishHideUnavailable, setDishHideUnavailable] = useState(false);
  const [dishFeatured, setDishFeatured] = useState(false);

  // Delivery Zone form state
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState<string>(ANNABA_MUNICIPALITIES[0]);
  const [customZoneName, setCustomZoneName] = useState('');
  const [zoneFee, setZoneFee] = useState('');
  const [zoneMinutes, setZoneMinutes] = useState('');
  const [zoneActive, setZoneActive] = useState(true);

  // Settings form state
  const [settingsDeliveryOpen, setSettingsDeliveryOpen] = useState(settings.isDeliveryOpen);
  const [settingsHours, setSettingsHours] = useState(settings.openingHours);
  const [settingsPhonePrimary, setSettingsPhonePrimary] = useState(settings.phonePrimary);
  const [settingsPhoneWhatsapp, setSettingsPhoneWhatsapp] = useState(settings.phoneWhatsapp);
  const [settingsAnnouncement, setSettingsAnnouncement] = useState(settings.announcement);
  const [settingsGallery, setSettingsGallery] = useState<string[]>(settings.galleryImages);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  // Testimonials state & form
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [editingTestimonialId, setEditingTestimonialId] = useState<string | null>(null);
  const [revCustomerName, setRevCustomerName] = useState('');
  const [revCustomerArea, setRevCustomerArea] = useState('');
  const [revDishOrdered, setRevDishOrdered] = useState('');
  const [revRating, setRevRating] = useState<number>(5);
  const [revComment, setRevComment] = useState('');
  const [revPublished, setRevPublished] = useState(true);

  useEffect(() => {
    setSettingsDeliveryOpen(settings.isDeliveryOpen);
    setSettingsHours(settings.openingHours);
    setSettingsPhonePrimary(settings.phonePrimary);
    setSettingsPhoneWhatsapp(settings.phoneWhatsapp);
    setSettingsAnnouncement(settings.announcement);
    setSettingsGallery(settings.galleryImages);
  }, [settings]);

  useEffect(() => {
    if (!dishCategoryId && categories.length > 0) {
      setDishCategoryId(categories[0].id);
    }
  }, [categories, dishCategoryId]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAuthorizedAdmin(false);
        setAuthLoading(false);
        return;
      }
      const isVerified = currentUser.emailVerified;
      const matchesBootstrapped =
        isVerified && currentUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      if (matchesBootstrapped) {
        setIsAuthorizedAdmin(true);
        setAuthLoading(false);
        return;
      }
      if (isVerified) {
        const existsInRegistry = await checkIsAdminUser(currentUser.uid);
        setIsAuthorizedAdmin(existsInRegistry);
      } else {
        setIsAuthorizedAdmin(false);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isAuthorizedAdmin) {
      setOrders([]);
      setTestimonials([]);
      return;
    }
    setOrdersLoading(true);
    const unsubOrders = subscribeAdminOrders(
      (list) => {
        setOrders(list);
        setOrdersLoading(false);
      },
      () => {
        setOrdersLoading(false);
        setNotice({ type: 'error', text: 'تعذر تحميل الطلبات من قاعدة البيانات.' });
      }
    );
    const unsubTestimonials = subscribeAdminTestimonials(
      (list) => {
        setTestimonials(list);
      },
      () => {
        setNotice({ type: 'error', text: 'تعذر تحميل تقييمات العملاء.' });
      }
    );
    return () => {
      unsubOrders();
      unsubTestimonials();
    };
  }, [isAuthorizedAdmin]);

  const dishAvailabilityMap = useMemo(() => {
    const map = new Map<string, boolean>();
    dishes.forEach((d) => map.set(d.id, d.isAvailable));
    return map;
  }, [dishes]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const kpis = useMemo(() => {
    const totalCount = orders.length;
    const newCount = orders.filter((o) => o.status === 'received').length;
    const preparingCount = orders.filter(
      (o) =>
        o.status === 'confirmed' ||
        o.status === 'pending_processing' ||
        o.status === 'preparing' ||
        o.status === 'shipped'
    ).length;
    const completedCount = orders.filter((o) => o.status === 'delivered').length;
    const totalSales = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    return { totalCount, newCount, preparingCount, completedCount, totalSales };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;

    return orders.filter((order) => {
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) return false;

      if (q) {
        const matchOrder = order.orderNumber.toLowerCase().includes(q);
        const matchPhone =
          order.customerPhone.toLowerCase().includes(q) ||
          order.normalizedPhone.toLowerCase().includes(q);
        const matchName = order.customerName.toLowerCase().includes(q);
        if (!matchOrder && !matchPhone && !matchName) return false;
      }

      if (orderDateFilter !== 'all' && order.createdAt) {
        const orderDate = order.createdAt.toDate();
        const ts = orderDate.getTime();
        if (orderDateFilter === 'today' && ts < startOfToday) return false;
        if (orderDateFilter === 'week' && ts < sevenDaysAgo) return false;
        if (orderDateFilter === 'custom' && customDate) {
          const formatted = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(
            2,
            '0'
          )}-${String(orderDate.getDate()).padStart(2, '0')}`;
          if (formatted !== customDate) return false;
        }
      }

      return true;
    });
  }, [orders, orderSearch, orderStatusFilter, orderDateFilter, customDate]);

  const flashNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      console.error('Admin sign-in error:', error);
      setAuthError('تعذر تسجيل الدخول. يرجى السماح بالنافذة المنبثقة والمحاولة مجدداً.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // --- Orders Handlers ---
  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setBusyOrderId(order.id);
    try {
      const note = orderNoteDrafts[order.id] ?? order.adminNote ?? '';
      await updateOrderStatus(order, nextStatus, note);
      flashNotice(
        'success',
        `تم تحديث حالة الطلب ${order.orderNumber} إلى «${ORDER_STATUS_META[nextStatus].label}» بنجاح.`
      );
    } catch {
      flashNotice('error', 'تعذر تحديث حالة الطلب. يرجى المحاولة مرة أخرى.');
    } finally {
      setBusyOrderId(null);
    }
  };

  // --- Categories Handlers ---
  const handleCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) {
      flashNotice('error', 'يرجى إدخال اسم صنف لا يقل عن حرفين.');
      return;
    }
    try {
      const payload = {
        name: catName,
        description: catDesc,
        sortOrder: Number(catOrder) || 1,
        isActive: catActive,
      };
      if (editingCategoryId) {
        await updateCategory(editingCategoryId, payload);
        flashNotice('success', 'تم تحديث الصنف بنجاح.');
      } else {
        await createCategory(payload);
        flashNotice('success', 'تمت إضافة الصنف الجديد بنجاح.');
      }
      setEditingCategoryId(null);
      setCatName('');
      setCatDesc('');
      setCatOrder(String(categories.length + 2));
      setCatActive(true);
    } catch {
      flashNotice('error', 'حدث خطأ أثناء حفظ الصنف.');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const linkedDishes = dishes.filter((d) => d.categoryId === cat.id);
    if (linkedDishes.length > 0) {
      flashNotice(
        'error',
        `لا يمكن حذف الصنف «${cat.name}» لأنه يحتوي على ${linkedDishes.length} أطباق. انقلها أو احذفها أولاً.`
      );
      return;
    }
    try {
      await removeCategory(cat.id);
      flashNotice('success', `تم حذف الصنف «${cat.name}».`);
    } catch {
      flashNotice('error', 'تعذر حذف الصنف.');
    }
  };

  // --- Dishes Handlers ---
  const handleDishImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setDishImageUrl(compressed);
      flashNotice('success', 'تم تجهيز صورة الطبق بنجاح.');
    } catch (err) {
      flashNotice('error', err instanceof Error ? err.message : 'تعذر تحميل الصورة.');
    }
  };

  const handleDishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(dishPrice);
    if (!dishCategoryId) {
      flashNotice('error', 'يرجى إنشاء صنف طعام أولاً ثم اختياره للطبق.');
      return;
    }
    if (dishName.trim().length < 2) {
      flashNotice('error', 'يرجى إدخال اسم الطبق بشكل صحيح.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      flashNotice('error', 'يرجى إدخال سعر حقيقي أكبر من الصفر بالدينار الجزائري.');
      return;
    }
    if (!isValidImageSrc(dishImageUrl)) {
      flashNotice('error', 'رابط الصورة غير صالح. يرجى اختيار صورة أو رابط صحيح.');
      return;
    }

    try {
      const payload = {
        categoryId: dishCategoryId,
        name: dishName,
        description: dishDesc,
        price: numericPrice,
        imageUrl: dishImageUrl,
        isAvailable: dishAvailable,
        hideWhenUnavailable: dishHideUnavailable,
        featured: dishFeatured,
      };
      if (editingDishId) {
        await updateDish(editingDishId, payload);
        flashNotice('success', 'تم تحديث الطبق بنجاح.');
      } else {
        await createDish(payload);
        flashNotice('success', 'تمت إضافة الطبق الجديد إلى القائمة بنجاح.');
      }
      setEditingDishId(null);
      setDishName('');
      setDishDesc('');
      setDishPrice('');
      setDishImageUrl('');
      setDishAvailable(true);
      setDishHideUnavailable(false);
      setDishFeatured(false);
    } catch {
      flashNotice('error', 'تعذر حفظ الطبق في قاعدة البيانات.');
    }
  };

  const handleToggleDishAvailability = async (dish: Dish) => {
    try {
      await updateDish(dish.id, {
        categoryId: dish.categoryId,
        name: dish.name,
        description: dish.description,
        price: dish.price,
        imageUrl: dish.imageUrl,
        isAvailable: !dish.isAvailable,
        hideWhenUnavailable: dish.hideWhenUnavailable,
        featured: dish.featured,
      });
      flashNotice(
        'success',
        `تم تحديث توفر «${dish.name}» إلى ${!dish.isAvailable ? 'متوفر' : 'غير متوفر'}.`
      );
    } catch {
      flashNotice('error', 'تعذر تحديث حالة الطبق.');
    }
  };

  // --- Delivery Zone Handlers ---
  const handleZoneSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const finalName = zoneName === '__custom__' ? customZoneName.trim() : zoneName.trim();
    const numericFee = Number(zoneFee);

    if (finalName.length < 2) {
      flashNotice('error', 'يرجى اختيار أو إدخال اسم البلدية.');
      return;
    }
    if (zoneFee.trim() === '' || !Number.isFinite(numericFee) || numericFee < 0) {
      flashNotice('error', 'يرجى تحديد رسوم التوصيل بالدينار الجزائري (0 أو أكثر).');
      return;
    }

    try {
      const payload = {
        municipalityName: finalName,
        deliveryFee: numericFee,
        isActive: zoneActive,
        estimatedMinutes: zoneMinutes,
      };
      if (editingZoneId) {
        await updateDeliveryZone(editingZoneId, payload);
        flashNotice('success', `تم تحديث بلدية «${finalName}».`);
      } else {
        await createDeliveryZone(payload);
        flashNotice('success', `تمت إضافة بلدية «${finalName}» بنجاح.`);
      }
      setEditingZoneId(null);
      setZoneName(ANNABA_MUNICIPALITIES[0]);
      setCustomZoneName('');
      setZoneFee('');
      setZoneMinutes('');
      setZoneActive(true);
    } catch {
      flashNotice('error', 'تعذر حفظ بلدية التوصيل.');
    }
  };

  const handleToggleZoneActive = async (zone: DeliveryZone) => {
    try {
      await updateDeliveryZone(zone.id, {
        municipalityName: zone.municipalityName,
        deliveryFee: zone.deliveryFee,
        isActive: !zone.isActive,
        estimatedMinutes: zone.estimatedMinutes || '',
      });
      flashNotice(
        'success',
        `تم ${!zone.isActive ? 'تفعيل' : 'إيقاف'} التوصيل لبلدية «${zone.municipalityName}».`
      );
    } catch {
      flashNotice('error', 'تعذر تحديث حالة البلدية.');
    }
  };

  // --- Testimonials Handlers ---
  const handleTestimonialSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (revCustomerName.trim().length < 2) {
      flashNotice('error', 'يرجى إدخال اسم الزبون (حرفان على الأقل).');
      return;
    }
    if (revComment.trim().length < 5) {
      flashNotice('error', 'يرجى كتابة رأي الزبون بشكل واضح (5 أحرف على الأقل).');
      return;
    }
    try {
      const payload = {
        customerName: revCustomerName,
        customerArea: revCustomerArea,
        dishOrdered: revDishOrdered,
        rating: revRating,
        comment: revComment,
        isPublished: revPublished,
      };
      if (editingTestimonialId) {
        await updateTestimonial(editingTestimonialId, payload);
        flashNotice('success', 'تم تحديث التقييم بنجاح.');
      } else {
        await createTestimonial(payload);
        flashNotice('success', 'تمت إضافة تقييم الزبون بنجاح.');
      }
      setEditingTestimonialId(null);
      setRevCustomerName('');
      setRevCustomerArea('');
      setRevDishOrdered('');
      setRevRating(5);
      setRevComment('');
      setRevPublished(true);
    } catch {
      flashNotice('error', 'تعذر حفظ التقييم في قاعدة البيانات.');
    }
  };

  const handleToggleTestimonialPublished = async (review: Testimonial) => {
    try {
      await updateTestimonial(review.id, {
        customerName: review.customerName,
        customerArea: review.customerArea,
        dishOrdered: review.dishOrdered,
        rating: review.rating,
        comment: review.comment,
        isPublished: !review.isPublished,
      });
      flashNotice(
        'success',
        `تم ${!review.isPublished ? 'نشر' : 'إخفاء'} تقييم «${review.customerName}».`
      );
    } catch {
      flashNotice('error', 'تعذر تحديث حالة التقييم.');
    }
  };

  // --- Settings Handlers ---
  const handleGalleryUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setSettingsGallery((prev) => [...prev, compressed].slice(0, 12));
      flashNotice('success', 'تمت إضافة الصورة للمعرض (اضغط حفظ الإعدادات لتثبيتها).');
    } catch (err) {
      flashNotice('error', err instanceof Error ? err.message : 'تعذر قراءة الصورة.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await saveRestaurantSettings({
        isDeliveryOpen: settingsDeliveryOpen,
        openingHours: settingsHours,
        phonePrimary: settingsPhonePrimary,
        phoneWhatsapp: settingsPhoneWhatsapp,
        announcement: settingsAnnouncement,
        galleryImages: settingsGallery,
      });
      flashNotice('success', 'تم حفظ إعدادات مطعم ريان بنجاح.');
    } catch {
      flashNotice('error', 'تعذر حفظ الإعدادات.');
    }
  };

  // --- Authentication Gate Views ---
  if (authLoading) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-[#F6F1E9] p-6">
        <p className="font-display text-base font-bold text-[#665852]">
          جاري التحقق من صلاحية الدخول...
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="flex min-h-[75vh] items-center justify-center bg-[#F6F1E9] p-4 sm:p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-7 text-center sm:p-9">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF2F3] text-[#611624]">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-black text-[#241614]">
            لوحة تحكم مدير مطعم ريان
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#665852]">
            هذه المساحة محمية ومخصصة لإدارة الطلبات، قائمة الطعام، وأسعار التوصيل. يرجى تسجيل
            الدخول بحساب المدير المعتمد للمتابعة.
          </p>

          {authError && (
            <p className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-bold text-[#B91C1C]">
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#611624] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
          >
            <span>تسجيل الدخول الآمن للمدير</span>
          </button>
        </div>
      </section>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <section className="flex min-h-[75vh] items-center justify-center bg-[#F6F1E9] p-4 sm:p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#FECACA] bg-[#FFFDF9] p-7 text-center sm:p-9">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#B91C1C]">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-xl font-black text-[#241614]">
            هذا الحساب غير مخوّل للإدارة
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#665852]">
            تم تسجيل الدخول بالبريد <strong dir="ltr">{user.email}</strong>، لكنه لا يملك صلاحيات
            مدير مطعم ريان.
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DFD2BE] px-6 py-2.5 text-sm font-bold text-[#241614] hover:border-[#611624]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </section>
    );
  }

  const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'orders', label: `الطلبات (${orders.length})`, icon: ClipboardList },
    { id: 'menu', label: 'قائمة الطعام', icon: UtensilsCrossed },
    { id: 'delivery', label: 'التوصيل', icon: Truck },
    { id: 'testimonials', label: `التقييمات (${testimonials.length})`, icon: MessageSquareQuote },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
  ];

  return (
    <section className="min-h-[80vh] bg-[#F6F1E9] py-8 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Top Admin Header */}
        <div className="flex flex-col gap-4 border-b border-[#E5DACB] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-[#B98C39]">لوحة إدارة مطعم ريان</p>
            <h1 className="mt-1 font-display text-2xl font-black text-[#241614] sm:text-3xl">
              إدارة المطعم والطلبات
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-[#665852]" dir="ltr">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD2BE] bg-[#FFFDF9] px-4 py-2 text-xs font-bold text-[#241614] transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="أقسام لوحة التحكم"
          className="mt-6 flex items-center gap-2 overflow-x-auto pb-2"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#611624] text-white'
                    : 'border border-[#E5DACB] bg-[#FFFDF9] text-[#4A3B36] hover:border-[#611624] hover:text-[#611624]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Global Feedback Toast */}
        {notice && (
          <div
            role="status"
            className={`mt-5 rounded-xl border px-4 py-3 text-sm font-bold ${
              notice.type === 'success'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="mt-6 space-y-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5">
                <p className="text-xs font-bold text-[#665852]">عدد الطلبات</p>
                <p className="mt-2 font-display text-3xl font-black text-[#241614] tabular-nums">
                  {kpis.totalCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5">
                <p className="text-xs font-bold text-[#8A5A12]">الطلبات الجديدة</p>
                <p className="mt-2 font-display text-3xl font-black text-[#B45309] tabular-nums">
                  {kpis.newCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5">
                <p className="text-xs font-bold text-[#1D4ED8]">قيد التحضير والتوصيل</p>
                <p className="mt-2 font-display text-3xl font-black text-[#1D4ED8] tabular-nums">
                  {kpis.preparingCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5">
                <p className="text-xs font-bold text-[#15803D]">الطلبات المكتملة</p>
                <p className="mt-2 font-display text-3xl font-black text-[#15803D] tabular-nums">
                  {kpis.completedCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DFBA6B] bg-[#241614] p-5 text-white">
                <p className="text-xs font-bold text-[#DFBA6B]">إجمالي المبيعات</p>
                <p className="mt-2 font-display text-2xl font-black text-white tabular-nums">
                  {formatDzd(kpis.totalSales)}
                </p>
              </div>
            </div>

            {/* Readiness Quick Checklist */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 lg:col-span-5">
                <h2 className="font-display text-lg font-extrabold text-[#241614]">
                  جاهزية المطعم لاستقبال الطلبات
                </h2>
                <ul className="mt-4 divide-y divide-[#EFE7DA] text-sm">
                  <li className="flex items-center justify-between py-3">
                    <span>الأصناف المضافة</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('menu')}
                      className="font-display font-bold text-[#611624] tabular-nums hover:underline"
                    >
                      {categories.length} صنف
                    </button>
                  </li>
                  <li className="flex items-center justify-between py-3">
                    <span>الأطباق المتوفرة</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('menu')}
                      className="font-display font-bold text-[#611624] tabular-nums hover:underline"
                    >
                      {dishes.filter((d) => d.isAvailable).length} / {dishes.length} طبق
                    </button>
                  </li>
                  <li className="flex items-center justify-between py-3">
                    <span>بلديات التوصيل المفعّلة</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('delivery')}
                      className="font-display font-bold text-[#611624] tabular-nums hover:underline"
                    >
                      {zones.filter((z) => z.isActive).length} بلدية
                    </button>
                  </li>
                  <li className="flex items-center justify-between py-3">
                    <span>حالة استقبال التوصيل</span>
                    <span
                      className={`font-bold ${
                        settings.isDeliveryOpen ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {settings.isDeliveryOpen ? 'مفتوح' : 'متوقف مؤقتاً'}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold text-[#241614]">
                    أحدث الطلبات الواردة
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#611624] hover:underline"
                  >
                    عرض جميع الطلبات
                  </button>
                </div>

                {ordersLoading ? (
                  <p className="mt-6 text-sm text-[#665852]">جاري تحميل الطلبات...</p>
                ) : orders.length === 0 ? (
                  <p className="mt-6 text-sm text-[#665852]">
                    لا توجد طلبات مسجّلة حتى الآن. سيظهر كل طلب جديد هنا فور إرساله من الزبون.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#EFE7DA]">
                    {orders.slice(0, 5).map((order) => {
                      const meta = ORDER_STATUS_META[order.status];
                      return (
                        <li
                          key={order.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div>
                            <p className="font-display font-extrabold text-[#241614]">
                              <span dir="ltr" className="tabular-nums">
                                {order.orderNumber}
                              </span>{' '}
                              <span className="font-normal text-[#665852]">
                                — {order.customerName} ({order.municipalityName})
                              </span>
                            </p>
                            <p className="mt-0.5 text-xs text-[#665852]">
                              {formatArabicDateTime(
                                order.createdAt ? order.createdAt.toDate() : null
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-display font-black text-[#611624] tabular-nums">
                              {formatDzd(order.total)}
                            </span>
                            <span
                              className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${meta.toneClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="mt-6 space-y-6">
            {/* Search & Filters */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#857770]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="بحث برقم الطلب أو الهاتف..."
                  className="min-h-[44px] w-full rounded-xl border border-[#DFD2BE] bg-white py-2 pr-9 pl-3 text-sm focus:border-[#611624] focus:outline-none"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                aria-label="تصفية حسب الحالة"
                className="min-h-[44px] rounded-xl border border-[#DFD2BE] bg-white px-3 py-2 text-sm font-bold text-[#241614] focus:border-[#611624] focus:outline-none"
              >
                <option value="all">جميع الحالات</option>
                {ALL_ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_META[st].label}
                  </option>
                ))}
              </select>

              <select
                value={orderDateFilter}
                onChange={(e) =>
                  setOrderDateFilter(e.target.value as 'all' | 'today' | 'week' | 'custom')
                }
                aria-label="تصفية حسب التاريخ"
                className="min-h-[44px] rounded-xl border border-[#DFD2BE] bg-white px-3 py-2 text-sm font-bold text-[#241614] focus:border-[#611624] focus:outline-none"
              >
                <option value="all">جميع التواريخ</option>
                <option value="today">طلبات اليوم</option>
                <option value="week">آخر 7 أيام</option>
                <option value="custom">تاريخ محدد</option>
              </select>

              {orderDateFilter === 'custom' && (
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[#DFD2BE] bg-white px-3 py-2 text-sm focus:border-[#611624] focus:outline-none"
                />
              )}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-10 text-center text-sm text-[#665852]">
                لا توجد طلبات مطابقة لخيارات البحث الحالية.
              </div>
            ) : (
              <div className="space-y-5">
                {filteredOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  const noteDraft = orderNoteDrafts[order.id] ?? order.adminNote ?? '';
                  const isBusy = busyOrderId === order.id;

                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5 sm:p-6"
                    >
                      {/* Top row */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE7DA] pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <span
                              dir="ltr"
                              className="font-display text-lg font-black text-[#611624] tabular-nums"
                            >
                              {order.orderNumber}
                            </span>
                            <span
                              className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${meta.toneClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#665852]">
                            {formatArabicDateTime(
                              order.createdAt ? order.createdAt.toDate() : null
                            )}
                          </p>
                        </div>

                        <div className="text-left">
                          <p className="font-display text-xl font-black text-[#241614] tabular-nums">
                            {formatDzd(order.total)}
                          </p>
                          <p className="text-xs text-[#665852] tabular-nums">
                            الأطباق: {formatDzd(order.subtotal)} · التوصيل:{' '}
                            {formatDzd(order.deliveryFee)}
                          </p>
                        </div>
                      </div>

                      {/* Customer & Items Grid */}
                      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="space-y-2 text-sm lg:col-span-5">
                          <h3 className="font-display text-sm font-extrabold text-[#241614]">
                            معلومات الزبون والتوصيل
                          </h3>
                          <p>
                            <span className="text-[#665852]">الاسم:</span>{' '}
                            <strong>{order.customerName}</strong>
                          </p>
                          <p>
                            <span className="text-[#665852]">الهاتف:</span>{' '}
                            <a
                              href={`tel:${order.normalizedPhone}`}
                              dir="ltr"
                              className="font-bold text-[#611624] underline tabular-nums"
                            >
                              {order.customerPhone}
                            </a>
                          </p>
                          <p>
                            <span className="text-[#665852]">البلدية:</span>{' '}
                            <strong>{order.municipalityName}</strong>
                          </p>
                          <p>
                            <span className="text-[#665852]">العنوان:</span> {order.address}
                          </p>
                          {order.notes && (
                            <p className="rounded-lg bg-[#FAF6F0] p-2.5 text-xs text-[#4A3B36]">
                              <strong>ملاحظة الزبون:</strong> {order.notes}
                            </p>
                          )}
                        </div>

                        <div className="lg:col-span-7">
                          <h3 className="font-display text-sm font-extrabold text-[#241614]">
                            تفاصيل الأطباق ومراجعة التوفر
                          </h3>
                          <ul className="mt-2 divide-y divide-[#EFE7DA] rounded-xl border border-[#EFE7DA] bg-[#FAF6F0] px-3.5 text-sm">
                            {order.items.map((item, idx) => {
                              const currentAvail = dishAvailabilityMap.get(item.dishId);
                              return (
                                <li
                                  key={`${item.dishId}-${idx}`}
                                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                                >
                                  <div>
                                    <span className="font-bold text-[#241614]">
                                      {item.dishName}
                                    </span>{' '}
                                    <span className="text-xs font-bold text-[#665852] tabular-nums">
                                      × {item.quantity}
                                    </span>
                                    {currentAvail !== undefined && (
                                      <span
                                        className={`mr-2 text-xs font-bold ${
                                          currentAvail ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                        }`}
                                      >
                                        ({currentAvail ? 'متوفر في القائمة' : 'غير متوفر حالياً'})
                                      </span>
                                    )}
                                  </div>
                                  <span className="font-bold text-[#241614] tabular-nums">
                                    {formatDzd(item.unitPrice * item.quantity)}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>

                      {/* Controls: Quick Accept/Reject + Status Dropdown + Customer Note */}
                      <div className="mt-5 flex flex-col gap-3 border-t border-[#EFE7DA] pt-4 lg:flex-row lg:items-end lg:justify-between">
                        <div className="flex-1">
                          <label
                            htmlFor={`note-${order.id}`}
                            className="block text-xs font-bold text-[#665852]"
                          >
                            ملاحظة للزبون (تظهر مباشرة في صفحة تتبع طلبي)
                          </label>
                          <input
                            id={`note-${order.id}`}
                            type="text"
                            maxLength={250}
                            value={noteDraft}
                            onChange={(e) =>
                              setOrderNoteDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="مثال: الطلب قيد التحضير وسيصل خلال 30 دقيقة..."
                            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#DFD2BE] bg-white px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {order.status === 'received' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(order, 'confirmed')}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-60"
                              >
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                <span>قبول وتأكيد</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(order, 'cancelled')}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#B91C1C] px-4 py-2 text-xs font-bold text-white hover:bg-[#991B1B] disabled:opacity-60"
                              >
                                <XCircle className="h-4 w-4" aria-hidden="true" />
                                <span>رفض وإلغاء</span>
                              </button>
                            </>
                          )}

                          <select
                            disabled={isBusy}
                            value={order.status}
                            aria-label={`تغيير حالة الطلب ${order.orderNumber}`}
                            onChange={(e) =>
                              void handleStatusChange(order, e.target.value as OrderStatus)
                            }
                            className="min-h-[42px] rounded-xl border border-[#611624] bg-white px-3.5 py-2 text-xs font-bold text-[#611624] focus:outline-none"
                          >
                            {ALL_ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MENU MANAGEMENT (CATEGORIES + DISHES) */}
        {activeTab === 'menu' && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Categories Panel */}
            <div className="space-y-6 lg:col-span-4">
              <form
                onSubmit={handleCategorySubmit}
                className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5 space-y-4"
              >
                <h2 className="font-display text-lg font-extrabold text-[#241614]">
                  {editingCategoryId ? 'تعديل صنف طعام' : 'إضافة صنف طعام جديد'}
                </h2>

                <div>
                  <label htmlFor="cat-name" className="block text-xs font-bold text-[#3A2B27]">
                    اسم الصنف *
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    required
                    maxLength={60}
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="مثال: أطباق تقليدية، شربة ومقبلات، مشويات..."
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cat-desc" className="block text-xs font-bold text-[#3A2B27]">
                    وصف مختصر (اختياري)
                  </label>
                  <input
                    id="cat-desc"
                    type="text"
                    maxLength={200}
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cat-order" className="block text-xs font-bold text-[#3A2B27]">
                      ترتيب العرض
                    </label>
                    <input
                      id="cat-order"
                      type="number"
                      min={0}
                      max={1000}
                      value={catOrder}
                      onChange={(e) => setCatOrder(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                    />
                  </div>
                  <label className="mt-6 inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#241614]">
                    <input
                      type="checkbox"
                      checked={catActive}
                      onChange={(e) => setCatActive(e.target.checked)}
                      className="h-4 w-4 accent-[#611624]"
                    />
                    <span>صنف مفعّل</span>
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#611624] px-4 py-2 text-sm font-bold text-white hover:bg-[#450D17]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{editingCategoryId ? 'حفظ التعديل' : 'إضافة الصنف'}</span>
                  </button>
                  {editingCategoryId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategoryId(null);
                        setCatName('');
                        setCatDesc('');
                      }}
                      className="min-h-[44px] rounded-xl border border-[#DFD2BE] px-4 text-sm font-bold text-[#665852]"
                    >
                      إلغاء
                    </button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-5">
                <h3 className="font-display text-base font-extrabold text-[#241614]">
                  الأصناف الحالية ({categories.length})
                </h3>
                {categories.length === 0 ? (
                  <p className="mt-3 text-xs text-[#665852]">
                    ابدأ بإضافة أول صنف طعام هنا لتتمكن من إضافة الأطباق داخله.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#EFE7DA]">
                    {categories.map((cat) => (
                      <li
                        key={cat.id}
                        className="flex items-center justify-between gap-2 py-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-[#241614]">{cat.name}</p>
                          <p className="text-xs text-[#665852]">
                            {cat.isActive ? 'ظاهر للزبائن' : 'مخفي'} · الترتيب: {cat.sortOrder}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setCatName(cat.name);
                              setCatDesc(cat.description || '');
                              setCatOrder(String(cat.sortOrder));
                              setCatActive(cat.isActive);
                            }}
                            aria-label={`تعديل ${cat.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#665852] hover:bg-[#FAF6F0] hover:text-[#611624]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(cat)}
                            aria-label={`حذف ${cat.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#665852] hover:bg-red-50 hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Dishes Panel */}
            <div className="space-y-6 lg:col-span-8">
              <form
                onSubmit={handleDishSubmit}
                className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-extrabold text-[#241614]">
                  {editingDishId ? 'تعديل بيانات الطبق' : 'إضافة طبق جديد إلى القائمة'}
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="dish-name" className="block text-xs font-bold text-[#3A2B27]">
                      اسم الطبق *
                    </label>
                    <input
                      id="dish-name"
                      type="text"
                      required
                      maxLength={80}
                      value={dishName}
                      onChange={(e) => setDishName(e.target.value)}
                      placeholder="مثال: شربة فريك، دجاج محمّر مع بيري..."
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="dish-price" className="block text-xs font-bold text-[#3A2B27]">
                      السعر الحقيقي (دج) *
                    </label>
                    <input
                      id="dish-price"
                      type="number"
                      required
                      min={1}
                      max={1000000}
                      value={dishPrice}
                      onChange={(e) => setDishPrice(e.target.value)}
                      placeholder="مثال: 650"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dish-category"
                      className="block text-xs font-bold text-[#3A2B27]"
                    >
                      الصنف *
                    </label>
                    <select
                      id="dish-category"
                      required
                      value={dishCategoryId}
                      onChange={(e) => setDishCategoryId(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] bg-white px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                    >
                      {categories.length === 0 ? (
                        <option value="">أضف صنفاً أولاً من القائمة الجانبية</option>
                      ) : (
                        categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="dish-image" className="block text-xs font-bold text-[#3A2B27]">
                      صورة الطبق الحقيقية (رابط أو رفع من جهازك)
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        id="dish-image"
                        type="text"
                        dir="ltr"
                        value={
                          dishImageUrl.startsWith('data:image/')
                            ? 'تم رفع صورة مضغوطة من الجهاز'
                            : dishImageUrl
                        }
                        onChange={(e) => setDishImageUrl(e.target.value)}
                        placeholder="اتركه فارغاً أو أضف رابطاً..."
                        className="min-h-[44px] flex-1 rounded-xl border border-[#DFD2BE] px-3 py-2 text-xs focus:border-[#611624] focus:outline-none"
                      />
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#611624] bg-[#FAF2F3] px-3.5 text-xs font-bold text-[#611624] hover:bg-[#F3E2E5] whitespace-nowrap shrink-0">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>رفع صورة</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleDishImageFile(e)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Quick selector for the owner's uploaded real Restaurant Rayan photos */}
                <div>
                  <p className="text-xs font-bold text-[#665852]">
                    أو اختر مباشرة من صور مطعم ريان المرفوعة:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {RESTAURANT_REAL_ASSETS.uploadedLibrary.map((asset) => (
                      <button
                        key={asset.url}
                        type="button"
                        onClick={() => setDishImageUrl(asset.url)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          dishImageUrl === asset.url
                            ? 'border-[#611624] bg-[#FAF2F3] text-[#611624]'
                            : 'border-[#E5DACB] bg-white text-[#4A3B36] hover:border-[#B98C39]'
                        }`}
                      >
                        <img
                          src={asset.url}
                          alt={asset.label}
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 rounded object-cover"
                        />
                        <span>{asset.label}</span>
                      </button>
                    ))}
                    {dishImageUrl && (
                      <button
                        type="button"
                        onClick={() => setDishImageUrl('')}
                        className="rounded-xl border border-[#E5DACB] px-3 py-1.5 text-xs font-bold text-[#B91C1C]"
                      >
                        إزالة الصورة
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="dish-desc" className="block text-xs font-bold text-[#3A2B27]">
                    وصف الطبق ومكوناته
                  </label>
                  <textarea
                    id="dish-desc"
                    rows={2}
                    maxLength={350}
                    value={dishDesc}
                    onChange={(e) => setDishDesc(e.target.value)}
                    placeholder="وصف شهي ومختصر للطبق..."
                    className="mt-1.5 w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-5 pt-1 text-xs font-bold text-[#241614]">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={dishAvailable}
                      onChange={(e) => setDishAvailable(e.target.checked)}
                      className="h-4 w-4 accent-[#611624]"
                    />
                    <span>متوفر للطلب</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={dishHideUnavailable}
                      onChange={(e) => setDishHideUnavailable(e.target.checked)}
                      className="h-4 w-4 accent-[#611624]"
                    />
                    <span>إخفاء من القائمة عند عدم التوفر</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={dishFeatured}
                      onChange={(e) => setDishFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#611624]"
                    />
                    <span>إبراز في الصفحة الرئيسية</span>
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#450D17]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{editingDishId ? 'حفظ تعديلات الطبق' : 'إضافة الطبق للقائمة'}</span>
                  </button>
                  {editingDishId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDishId(null);
                        setDishName('');
                        setDishDesc('');
                        setDishPrice('');
                        setDishImageUrl('');
                      }}
                      className="min-h-[46px] rounded-xl border border-[#DFD2BE] px-5 text-sm font-bold text-[#665852]"
                    >
                      إلغاء
                    </button>
                  )}
                </div>
              </form>

              {/* Dishes Table / List */}
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6">
                <h3 className="font-display text-base font-extrabold text-[#241614]">
                  الأطباق المسجّلة ({dishes.length})
                </h3>
                {dishes.length === 0 ? (
                  <p className="mt-3 text-sm text-[#665852]">
                    لم تُضف أي أطباق بعد. أضف أول طبق من النموذج أعلاه وسيظهر فوراً في قائمة الزبائن.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#EFE7DA]">
                    {dishes.map((dish) => (
                      <li
                        key={dish.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#EFE7DA]">
                            <ResilientImage
                              src={dish.imageUrl}
                              alt={dish.name}
                              emptyLabel="طبق"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-extrabold text-[#241614]">
                              {dish.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#665852]">
                              {categoryMap.get(dish.categoryId) || 'صنف'} ·{' '}
                              <strong className="text-[#611624] tabular-nums">
                                {formatDzd(dish.price)}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleDishAvailability(dish)}
                            className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold ${
                              dish.isAvailable
                                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                            }`}
                          >
                            {dish.isAvailable ? 'متوفر' : 'غير متوفر'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingDishId(dish.id);
                              setDishCategoryId(dish.categoryId);
                              setDishName(dish.name);
                              setDishDesc(dish.description);
                              setDishPrice(String(dish.price));
                              setDishImageUrl(dish.imageUrl);
                              setDishAvailable(dish.isAvailable);
                              setDishHideUnavailable(dish.hideWhenUnavailable);
                              setDishFeatured(dish.featured);
                            }}
                            aria-label={`تعديل ${dish.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#4A3B36] hover:border-[#611624] hover:text-[#611624]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await removeDish(dish.id);
                                flashNotice('success', `تم حذف الطبق «${dish.name}».`);
                              } catch {
                                flashNotice('error', 'تعذر حذف الطبق.');
                              }
                            }}
                            aria-label={`حذف ${dish.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#665852] hover:border-[#B91C1C] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DELIVERY MANAGEMENT (ANNABA MUNICIPALITIES) */}
        {activeTab === 'delivery' && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleZoneSubmit}
              className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 space-y-4 lg:col-span-5"
            >
              <h2 className="font-display text-lg font-extrabold text-[#241614]">
                {editingZoneId ? 'تعديل بلدية توصيل' : 'إضافة بلدية توصيل (ولاية عنابة)'}
              </h2>
              <p className="text-xs leading-relaxed text-[#665852]">
                حدد البلديات المدعومة وسعر التوصيل الحقيقي لكل بلدية. البلديات غير المضافة أو
                الموقوفة لا يمكن للزبون الطلب إليها.
              </p>

              <div>
                <label htmlFor="zone-select" className="block text-xs font-bold text-[#3A2B27]">
                  البلدية *
                </label>
                <select
                  id="zone-select"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] bg-white px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                >
                  {ANNABA_MUNICIPALITIES.map((commune) => (
                    <option key={commune} value={commune}>
                      {commune}
                    </option>
                  ))}
                  <option value="__custom__">منطقة أو حي آخر داخل عنابة...</option>
                </select>
              </div>

              {zoneName === '__custom__' && (
                <div>
                  <label htmlFor="zone-custom" className="block text-xs font-bold text-[#3A2B27]">
                    اسم المنطقة أو البلدية *
                  </label>
                  <input
                    id="zone-custom"
                    type="text"
                    required
                    maxLength={80}
                    value={customZoneName}
                    onChange={(e) => setCustomZoneName(e.target.value)}
                    placeholder="اكتب اسم المنطقة..."
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="zone-fee" className="block text-xs font-bold text-[#3A2B27]">
                    سعر التوصيل (دج) *
                  </label>
                  <input
                    id="zone-fee"
                    type="number"
                    required
                    min={0}
                    max={100000}
                    value={zoneFee}
                    onChange={(e) => setZoneFee(e.target.value)}
                    placeholder="مثال: 250"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="zone-mins" className="block text-xs font-bold text-[#3A2B27]">
                    المدة التقريبية (اختياري)
                  </label>
                  <input
                    id="zone-mins"
                    type="text"
                    maxLength={40}
                    value={zoneMinutes}
                    onChange={(e) => setZoneMinutes(e.target.value)}
                    placeholder="مثال: 25 – 35 دقيقة"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#241614]">
                <input
                  type="checkbox"
                  checked={zoneActive}
                  onChange={(e) => setZoneActive(e.target.checked)}
                  className="h-4 w-4 accent-[#611624]"
                />
                <span>التوصيل مفعّل لهذه البلدية</span>
              </label>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#611624] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#450D17]"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>{editingZoneId ? 'حفظ التعديل' : 'حفظ البلدية'}</span>
                </button>
                {editingZoneId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingZoneId(null);
                      setZoneFee('');
                      setZoneMinutes('');
                    }}
                    className="min-h-[46px] rounded-xl border border-[#DFD2BE] px-4 text-sm font-bold text-[#665852]"
                  >
                    إلغاء
                  </button>
                )}
              </div>
            </form>

            <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 lg:col-span-7">
              <h3 className="font-display text-base font-extrabold text-[#241614]">
                بلديات التوصيل المسجّلة ({zones.length})
              </h3>
              {zones.length === 0 ? (
                <p className="mt-4 text-sm text-[#665852]">
                  لم تُضف أي بلدية بعد. أضف بلديات عنابة وحدد رسوم التوصيل لتفعيل الطلبات.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#EFE7DA]">
                  {zones.map((zone) => (
                    <li
                      key={zone.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
                    >
                      <div>
                        <p className="font-display font-extrabold text-[#241614]">
                          {zone.municipalityName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#665852]">
                          رسوم التوصيل:{' '}
                          <strong className="text-[#611624] tabular-nums">
                            {formatDzd(zone.deliveryFee)}
                          </strong>
                          {zone.estimatedMinutes ? ` · ${zone.estimatedMinutes}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleZoneActive(zone)}
                          className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold ${
                            zone.isActive
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                          }`}
                        >
                          {zone.isActive ? 'مفعّلة' : 'موقوفة'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingZoneId(zone.id);
                            if (
                              (ANNABA_MUNICIPALITIES as readonly string[]).includes(
                                zone.municipalityName
                              )
                            ) {
                              setZoneName(zone.municipalityName);
                              setCustomZoneName('');
                            } else {
                              setZoneName('__custom__');
                              setCustomZoneName(zone.municipalityName);
                            }
                            setZoneFee(String(zone.deliveryFee));
                            setZoneMinutes(zone.estimatedMinutes || '');
                            setZoneActive(zone.isActive);
                          }}
                          aria-label={`تعديل ${zone.municipalityName}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#4A3B36] hover:border-[#611624]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await removeDeliveryZone(zone.id);
                              flashNotice('success', `تم حذف بلدية «${zone.municipalityName}».`);
                            } catch {
                              flashNotice('error', 'تعذر حذف البلدية.');
                            }
                          }}
                          aria-label={`حذف ${zone.municipalityName}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#665852] hover:border-[#B91C1C] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: CUSTOMER TESTIMONIALS MANAGEMENT */}
        {activeTab === 'testimonials' && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleTestimonialSubmit}
              className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 space-y-4 lg:col-span-5"
            >
              <h2 className="font-display text-lg font-extrabold text-[#241614]">
                {editingTestimonialId ? 'تعديل تقييم الزبون' : 'إضافة تقييم زبون جديد'}
              </h2>
              <p className="text-xs leading-relaxed text-[#665852]">
                أضف آراء الزبائن الحقيقية ليتم عرضها بأناقة في قسم التقييمات بالصفحة الرئيسية.
              </p>

              <div>
                <label htmlFor="rev-name" className="block text-xs font-bold text-[#3A2B27]">
                  اسم الزبون *
                </label>
                <input
                  id="rev-name"
                  type="text"
                  required
                  maxLength={60}
                  value={revCustomerName}
                  onChange={(e) => setRevCustomerName(e.target.value)}
                  placeholder="مثال: أمين بن عبد الله"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-area" className="block text-xs font-bold text-[#3A2B27]">
                    المنطقة أو البلدية (اختياري)
                  </label>
                  <input
                    id="rev-area"
                    type="text"
                    maxLength={60}
                    value={revCustomerArea}
                    onChange={(e) => setRevCustomerArea(e.target.value)}
                    placeholder="مثال: سيدي إبراهيم، عنابة"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="rev-dish" className="block text-xs font-bold text-[#3A2B27]">
                    الطبق المطلوب (اختياري)
                  </label>
                  <input
                    id="rev-dish"
                    type="text"
                    maxLength={80}
                    value={revDishOrdered}
                    onChange={(e) => setRevDishOrdered(e.target.value)}
                    placeholder="مثال: شربة فريك ودجاج محمّر"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#3A2B27]">التقييم بالنجوم *</span>
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      aria-label={`${star} من 5 نجوم`}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                        star <= revRating
                          ? 'border-[#DFBA6B] bg-[#FEF6E7] text-[#B98C39]'
                          : 'border-[#E5DACB] bg-white text-[#CBBBA4]'
                      }`}
                    >
                      <Star
                        className={`h-5 w-5 ${star <= revRating ? 'fill-[#B98C39]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                  <span className="mr-2 font-display text-sm font-black text-[#611624] tabular-nums">
                    {revRating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="rev-comment" className="block text-xs font-bold text-[#3A2B27]">
                  نص رأي الزبون *
                </label>
                <textarea
                  id="rev-comment"
                  rows={4}
                  required
                  maxLength={450}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="اكتب رأي الزبون كما ورد..."
                  className="mt-1.5 w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#611624] focus:outline-none"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#241614]">
                <input
                  type="checkbox"
                  checked={revPublished}
                  onChange={(e) => setRevPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#611624]"
                />
                <span>نشر التقييم مباشرة على الصفحة الرئيسية</span>
              </label>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#611624] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#450D17]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{editingTestimonialId ? 'حفظ التعديل' : 'إضافة التقييم'}</span>
                </button>
                {editingTestimonialId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTestimonialId(null);
                      setRevCustomerName('');
                      setRevCustomerArea('');
                      setRevDishOrdered('');
                      setRevRating(5);
                      setRevComment('');
                      setRevPublished(true);
                    }}
                    className="min-h-[46px] rounded-xl border border-[#DFD2BE] px-4 text-sm font-bold text-[#665852]"
                  >
                    إلغاء
                  </button>
                )}
              </div>
            </form>

            <div className="rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 lg:col-span-7">
              <h3 className="font-display text-base font-extrabold text-[#241614]">
                التقييمات المسجّلة ({testimonials.length})
              </h3>
              {testimonials.length === 0 ? (
                <p className="mt-4 text-sm text-[#665852]">
                  لم تُضف أي تقييمات بعد. أضف أول تقييم من النموذج المجاور ليظهر فوراً في الصفحة
                  الرئيسية.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#EFE7DA]">
                  {testimonials.map((review) => (
                    <li key={review.id} className="space-y-2.5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-display text-sm font-extrabold text-[#241614]">
                              {review.customerName}
                            </p>
                            <span className="font-display text-xs font-bold text-[#B98C39] tabular-nums">
                              ★ {review.rating}/5
                            </span>
                          </div>
                          {(review.customerArea || review.dishOrdered) && (
                            <p className="mt-0.5 text-xs text-[#665852]">
                              {review.customerArea}
                              {review.customerArea && review.dishOrdered ? ' · ' : ''}
                              {review.dishOrdered}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleTestimonialPublished(review)}
                            className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold ${
                              review.isPublished
                                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                : 'border-[#E5DACB] bg-[#FAF6F0] text-[#665852]'
                            }`}
                          >
                            {review.isPublished ? 'منشور' : 'مخفي'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingTestimonialId(review.id);
                              setRevCustomerName(review.customerName);
                              setRevCustomerArea(review.customerArea);
                              setRevDishOrdered(review.dishOrdered);
                              setRevRating(review.rating);
                              setRevComment(review.comment);
                              setRevPublished(review.isPublished);
                            }}
                            aria-label={`تعديل تقييم ${review.customerName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#4A3B36] hover:border-[#611624]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await removeTestimonial(review.id);
                                flashNotice('success', `تم حذف تقييم «${review.customerName}».`);
                              } catch {
                                flashNotice('error', 'تعذر حذف التقييم.');
                              }
                            }}
                            aria-label={`حذف تقييم ${review.customerName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DACB] text-[#665852] hover:border-[#B91C1C] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm leading-relaxed text-[#4A3B36]">
                        &laquo;{review.comment}&raquo;
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: RESTAURANT SETTINGS & GALLERY */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-6 max-w-3xl space-y-6 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 sm:p-8"
          >
            <h2 className="font-display text-lg font-extrabold text-[#241614]">
              إعدادات المطعم والصور الحقيقية
            </h2>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E5DACB] bg-[#FAF6F0] p-4">
              <div>
                <p className="font-display text-sm font-extrabold text-[#241614]">
                  استقبال طلبات التوصيل حالياً
                </p>
                <p className="mt-0.5 text-xs text-[#665852]">
                  عند إيقاف هذا الخيار يتم تعليق استقبال الطلبات الجديدة مؤقتاً في الموقع.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settingsDeliveryOpen}
                onChange={(e) => setSettingsDeliveryOpen(e.target.checked)}
                className="h-5 w-5 accent-[#611624]"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-phone" className="block text-xs font-bold text-[#3A2B27]">
                  رقم الهاتف الرسمي للمطعم
                </label>
                <input
                  id="set-phone"
                  type="text"
                  dir="ltr"
                  maxLength={30}
                  value={settingsPhonePrimary}
                  onChange={(e) => setSettingsPhonePrimary(e.target.value)}
                  placeholder="أدخل رقم الهاتف الحقيقي..."
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-left text-sm focus:border-[#611624] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="set-wa" className="block text-xs font-bold text-[#3A2B27]">
                  رقم واتساب المطعم (اختياري)
                </label>
                <input
                  id="set-wa"
                  type="text"
                  dir="ltr"
                  maxLength={30}
                  value={settingsPhoneWhatsapp}
                  onChange={(e) => setSettingsPhoneWhatsapp(e.target.value)}
                  placeholder="أدخل رقم واتساب الحقيقي..."
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-left text-sm focus:border-[#611624] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-hours" className="block text-xs font-bold text-[#3A2B27]">
                أوقات العمل (اختياري)
              </label>
              <input
                id="set-hours"
                type="text"
                maxLength={120}
                value={settingsHours}
                onChange={(e) => setSettingsHours(e.target.value)}
                placeholder="مثال: يومياً من 11:00 صباحاً إلى 23:00 ليلاً"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-announcement" className="block text-xs font-bold text-[#3A2B27]">
                رسالة تنبيهية أعلى الموقع (اختياري)
              </label>
              <input
                id="set-announcement"
                type="text"
                maxLength={220}
                value={settingsAnnouncement}
                onChange={(e) => setSettingsAnnouncement(e.target.value)}
                placeholder="مثال: مرحباً بكم في مطعم ريان – التوصيل متاح اليوم..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-sm focus:border-[#611624] focus:outline-none"
              />
            </div>

            {/* Real Restaurant Gallery Editor */}
            <div className="border-t border-[#EFE7DA] pt-5">
              <h3 className="font-display text-sm font-extrabold text-[#241614]">
                صور معرض الصفحة الرئيسية ({settingsGallery.length} / 12)
              </h3>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  dir="ltr"
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  placeholder="أضف رابط صورة حقيقية..."
                  className="min-h-[44px] flex-1 rounded-xl border border-[#DFD2BE] px-3.5 py-2 text-xs focus:border-[#611624] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newGalleryUrl.trim() && isValidImageSrc(newGalleryUrl)) {
                      setSettingsGallery((prev) =>
                        [...prev, newGalleryUrl.trim()].slice(0, 12)
                      );
                      setNewGalleryUrl('');
                    }
                  }}
                  className="min-h-[44px] rounded-xl border border-[#611624] px-4 text-xs font-bold text-[#611624] hover:bg-[#FAF2F3]"
                >
                  إضافة رابط
                </button>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FAF2F3] border border-[#611624] px-4 text-xs font-bold text-[#611624]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>رفع من الجهاز</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleGalleryUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {settingsGallery.map((url, index) => (
                  <div
                    key={`${url}-${index}`}
                    className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#E5DACB] bg-[#EFE7DA]"
                  >
                    <ResilientImage src={url} alt={`صورة ${index + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsGallery((prev) => prev.filter((_, idx) => idx !== index))
                      }
                      aria-label="حذف الصورة من المعرض"
                      className="absolute top-2 left-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#241614]/80 text-white hover:bg-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#611624] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
            >
              حفظ جميع الإعدادات
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
