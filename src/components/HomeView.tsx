import { ArrowLeft, MapPin, Plus, Search, Star, Truck, UtensilsCrossed } from 'lucide-react';
import { formatDzd } from '../lib/orderUtils';
import {
  RESTAURANT_REAL_ASSETS,
  type DeliveryZone,
  type Dish,
  type RestaurantSettings,
  type Testimonial,
} from '../types/restaurant';
import { ResilientImage } from './ResilientImage';
import type { AdminTab } from './AdminDashboard';
import type { AppView } from './Navbar';

interface HomeViewProps {
  dishes: Dish[];
  zones: DeliveryZone[];
  settings: RestaurantSettings;
  testimonials: Testimonial[];
  loading: boolean;
  isAdmin: boolean;
  onNavigate: (view: AppView) => void;
  onOpenAdminTab: (tab: AdminTab) => void;
  onAddToCart: (dish: Dish) => void;
  onOrderNow: () => void;
}

export function HomeView({
  dishes,
  zones,
  settings,
  testimonials,
  loading,
  isAdmin,
  onNavigate,
  onOpenAdminTab,
  onAddToCart,
  onOrderNow,
}: HomeViewProps) {
  const activeZones = zones.filter((zone) => zone.isActive);
  const availableDishes = dishes.filter((dish) => dish.isAvailable);
  const featuredDishes = availableDishes
    .filter((dish) => dish.featured)
    .concat(availableDishes.filter((dish) => !dish.featured))
    .slice(0, 6);

  const gallerySlots =
    settings.galleryImages.length > 0
      ? settings.galleryImages
      : [RESTAURANT_REAL_ASSETS.storefront];

  return (
    <div>
      {/* Optional Admin Announcement Banner */}
      {settings.announcement.trim() !== '' && (
        <div className="border-b border-[#E5DACB] bg-[#611624] px-4 py-2.5 text-center text-sm font-medium text-[#FAF6F0]">
          {settings.announcement}
        </div>
      )}

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FAF5EC] via-[#F6F1E9] to-[#EFE8DC] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Typographic & Brand Column */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="flex items-center gap-3">
                <img
                  src={RESTAURANT_REAL_ASSETS.logo}
                  alt="شعار مطعم ريان – Restaurant Rayen"
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full border-2 border-[#B98C39] object-cover shadow-sm shrink-0"
                />
                <div>
                  <p className="font-display text-base font-extrabold text-[#611624]">
                    مطعم ريان
                  </p>
                  <p className="text-xs font-bold tracking-wide text-[#8A6728]" dir="ltr">
                    Restaurant Rayen
                  </p>
                </div>
              </div>

              <h1 className="mt-7 font-display text-balance text-[clamp(2.2rem,4.8vw,3.65rem)] font-black leading-[1.22] text-[#241614]">
                أكل بنين...{' '}
                <span className="text-[#611624]">كيما توكل في دارك</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-[1.9] text-[#584A44] sm:text-lg">
                في مطعم ريان نجمع بين أصالة الطبخ البيتي الجزائري، جودة المكونات الطازجة،
                والضيافة الراقية، لنقدّم لك أطباقاً شهية محضّرة يومياً بعناية وتصلك ساخنة أينما
                كنت.
              </p>

              {/* Prominent Location Line */}
              <div className="mt-6 flex items-center gap-2.5 text-sm font-bold text-[#3D2B27] sm:text-base">
                <MapPin className="h-5 w-5 shrink-0 text-[#B98C39]" aria-hidden="true" />
                <span>سيدي إبراهيم – ولاية عنابة، الجزائر</span>
              </div>

              {/* Primary & Secondary Actions */}
              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-7 py-3.5 text-base font-bold text-[#FFFDF9] transition-colors duration-200 hover:bg-[#450D17] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#611624] whitespace-nowrap shrink-0"
                >
                  <UtensilsCrossed className="h-5 w-5 text-[#DFBA6B] shrink-0" aria-hidden="true" />
                  <span>اكتشف قائمة الطعام</span>
                </button>

                <button
                  type="button"
                  onClick={onOrderNow}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-[#B98C39] bg-[#FFFDF9] px-7 py-3.5 text-base font-bold text-[#611624] transition-colors duration-200 hover:bg-[#611624] hover:border-[#611624] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#611624] whitespace-nowrap shrink-0"
                >
                  <span>اطلب الآن</span>
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Real Restaurant Storefront Showcase */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#DFD2BE] bg-[#241614] sm:min-h-[390px] lg:min-h-[460px]">
                <ResilientImage
                  src={RESTAURANT_REAL_ASSETS.storefront}
                  alt="واجهة مطعم ريان – سيدي إبراهيم، عنابة"
                  loading="eager"
                  emptyLabel="مساحة مخصصة لصورة واجهة المطعم"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241614]/80 via-[#241614]/15 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                  <p className="text-xs font-bold text-[#DFBA6B] sm:text-sm">
                    سيدي إبراهيم – عنابة
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
                    مطبخ تقليدي وأطباق متنوعة تحضّر يومياً بكل شغف
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Key Info Strip */}
          <div className="mt-12 grid grid-cols-1 gap-6 border-y border-[#DFD2BE] py-6 sm:grid-cols-3 lg:mt-16">
            <div>
              <p className="font-display text-base font-extrabold text-[#611624]">
                طبخ يومي طازج
              </p>
              <p className="mt-1 text-sm text-[#665852]">
                وصفات منزلية أصيلة بنكهة عنابية مميزة وجودة ثابتة.
              </p>
            </div>
            <div>
              <p className="font-display text-base font-extrabold text-[#611624]">
                طلب مباشر دون حساب
              </p>
              <p className="mt-1 text-sm text-[#665852]">
                اطلب وجبتك في ثوانٍ وتابع حالتها لحظة بلحظة عبر رقم الطلب.
              </p>
            </div>
            <div>
              <p className="font-display text-base font-extrabold text-[#611624]">
                توصيل في ولاية عنابة
              </p>
              <p className="mt-1 text-sm text-[#665852]">
                {settings.isDeliveryOpen
                  ? activeZones.length > 0
                    ? `نغطي حالياً ${activeZones.length} بلدية مفعّلة في الولاية.`
                    : 'توصيل منظم حسب البلديات المفعّلة من إدارة المطعم.'
                  : 'خدمة التوصيل متوقفة مؤقتاً حالياً من إدارة المطعم.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Menu Highlights (Real Dishes from Firestore) */}
      <section className="bg-[#FFFDF9] py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold text-[#B98C39]">مختارات من مطبخنا</p>
              <h2 className="mt-2 font-display text-2xl font-black text-[#241614] sm:text-3xl">
                أطباق <span className="text-[#611624]">متوفرة للطلب</span> الآن
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('menu')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#611624] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#450D17] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>إضافة طبق</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="inline-flex min-h-[44px] items-center gap-2 font-display text-sm font-bold text-[#611624] transition-colors hover:text-[#B98C39] whitespace-nowrap"
              >
                <span>عرض القائمة الكاملة</span>
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-2xl border border-[#E5DACB] bg-[#F6F1E9]"
                />
              ))}
            </div>
          ) : featuredDishes.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] p-8 text-center sm:p-12">
              <p className="font-display text-lg font-extrabold text-[#241614]">
                قائمة الطعام قيد التحديث حالياً
              </p>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#665852]">
                نحضّر لكم أطباقاً يومية شهية ومتجددة بعناية. يمكنكم تصفّح القائمة الكاملة أو
                العودة بعد قليل لاكتشاف جديد مطبخنا.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#611624] px-5 py-2.5 text-sm font-bold text-[#611624] transition-colors hover:bg-[#611624] hover:text-white"
                >
                  الانتقال إلى القائمة
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('menu')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>إضافة طبق جديد</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {featuredDishes.map((dish) => (
                <article
                  key={dish.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFE7DA]">
                    <ResilientImage
                      src={dish.imageUrl}
                      alt={dish.name}
                      emptyLabel="صورة الطبق تُضاف لاحقاً"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-extrabold text-[#241614]">
                        {dish.name}
                      </h3>
                      <span className="font-display text-base font-black text-[#611624] whitespace-nowrap tabular-nums">
                        {formatDzd(dish.price)}
                      </span>
                    </div>
                    {dish.description && (
                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#665852]">
                        {dish.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onAddToCart(dish)}
                      className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#611624] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>أضف إلى السلة</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Real Restaurant Photos Gallery (Editable from Admin) */}
      <section className="border-t border-[#E5DACB] bg-[#F6F1E9] py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-[#B98C39]">معرض الصور الحقيقية</p>
            <h2 className="mt-2 font-display text-2xl font-black text-[#241614] sm:text-3xl">
              لمحات من <span className="text-[#611624]">مطعم ريان</span> وأطباقه
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#665852] sm:text-base">
              صور حقيقية من مطعمنا وأطباقنا اليومية في سيدي إبراهيم – عنابة.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gallerySlots.map((imageUrl, idx) => (
              <div
                key={`${imageUrl}-${idx}`}
                className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5DACB] bg-[#FFFDF9]"
              >
                <ResilientImage
                  src={imageUrl}
                  alt={`صورة حقيقية من مطعم ريان ${idx + 1}`}
                  emptyLabel="صورة من مطعم ريان"
                  className="h-full w-full object-cover"
                />
              </div>
            ))}

            {/* Admin-only quick slot for adding more gallery photos */}
            {isAdmin && gallerySlots.length < 6 && (
              <button
                type="button"
                onClick={() => onOpenAdminTab('settings')}
                className="aspect-[4/3] overflow-hidden rounded-2xl border border-dashed border-[#CBBBA4] bg-[#FAF6F0] text-center transition-colors hover:border-[#611624]"
              >
                <ResilientImage
                  src=""
                  alt="مساحة مخصصة لإضافة صورة جديدة"
                  emptyLabel="إضافة صور جديدة للمعرض"
                  className="h-full w-full"
                />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. Customer Testimonials Section */}
      <section
        aria-labelledby="testimonials-heading"
        className="border-t border-[#E5DACB] bg-[#FFFDF9] py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-[#B98C39]">آراء زبائننا الكرام</p>
              <h2
                id="testimonials-heading"
                className="mt-2 font-display text-2xl font-black text-[#241614] sm:text-3xl"
              >
                ماذا يقول زبائن <span className="text-[#611624]">مطعم ريان</span>؟
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#665852] sm:text-base">
                انطباعات وتجارب حقيقية لزبائننا حول جودة الأطباق، النكهة البيتية، وسرعة التوصيل.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('testimonials')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#611624] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#450D17] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>إدارة التقييمات</span>
                </button>
              )}

              {testimonials.length > 0 && (
                <div className="flex items-center gap-3 rounded-xl border border-[#E5DACB] bg-[#FAF6F0] px-4 py-2.5">
                  <div>
                    <div className="flex items-center gap-1 text-[#B98C39]" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const avg =
                          testimonials.reduce((sum, item) => sum + item.rating, 0) /
                          testimonials.length;
                        return (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= Math.round(avg)
                                ? 'fill-[#B98C39] text-[#B98C39]'
                                : 'text-[#DFD2BE]'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#4A3B36] tabular-nums">
                      متوسط التقييم{' '}
                      {(
                        testimonials.reduce((sum, item) => sum + item.rating, 0) /
                        testimonials.length
                      ).toFixed(1)}{' '}
                      من 5 · {testimonials.length} تقييم
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {testimonials.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] p-8 text-center sm:p-10">
              <p className="font-display text-lg font-extrabold text-[#241614]">
                لا توجد تقييمات منشورة بعد
              </p>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#665852]">
                يسعدنا دائماً مشاركة آراء وتجارب زبائننا الكرام، وستظهر هنا أحدث التقييمات فور
                نشرها.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('testimonials')}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>إضافة أول تقييم</span>
                </button>
              )}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {testimonials.map((review) => (
                <figure
                  key={review.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] p-6 sm:p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1"
                        aria-label={`التقييم ${review.rating} من 5`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? 'fill-[#B98C39] text-[#B98C39]'
                                : 'text-[#DFD2BE]'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="font-display text-xs font-bold text-[#8A6728] tabular-nums">
                        {review.rating} / 5
                      </span>
                    </div>

                    <blockquote className="mt-4 text-[15px] leading-[1.9] text-[#241614]">
                      &laquo;{review.comment}&raquo;
                    </blockquote>
                  </div>

                  <figcaption className="mt-6 border-t border-[#E5DACB] pt-4">
                    <p className="font-display text-base font-extrabold text-[#611624]">
                      {review.customerName}
                    </p>
                    {(review.customerArea || review.dishOrdered) && (
                      <p className="mt-1 text-xs font-medium text-[#665852]">
                        {review.customerArea}
                        {review.customerArea && review.dishOrdered ? ' · ' : ''}
                        {review.dishOrdered ? `طلب: ${review.dishOrdered}` : ''}
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Concise Delivery Section */}
      <section className="border-t border-[#E5DACB] bg-[#241614] py-16 text-[#FAF6F0] sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-bold text-[#DFBA6B]">خدمة التوصيل في ولاية عنابة</p>
              <h2 className="mt-3 font-display text-balance text-2xl font-black leading-[1.3] text-white sm:text-4xl">
                طلبك علينا... ويوصلك <span className="text-[#DFBA6B]">ساخن لباب دارك</span>
              </h2>
              <p className="mt-4 text-base leading-[1.85] text-[#DDD2C5]">
                نوفّر خدمة توصيل منظمة إلى البلديات المفعّلة في ولاية عنابة، برسوم واضحة يحددها
                المطعم مسبقاً وحساب تلقائي للمبلغ الإجمالي قبل تأكيد الطلب.
              </p>

              {/* Active Municipalities List */}
              <div className="mt-7 border-t border-white/15 pt-6">
                <div className="flex items-center gap-2 text-sm font-bold text-[#DFBA6B]">
                  <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>البلديات المتاحة للتوصيل حالياً</span>
                </div>

                {!settings.isDeliveryOpen ? (
                  <p className="mt-3 text-sm text-[#FDE68A]">
                    تم إيقاف استقبال طلبات التوصيل مؤقتاً من طرف إدارة المطعم.
                  </p>
                ) : activeZones.length === 0 ? (
                  <p className="mt-3 text-sm text-[#CFC3B5]">
                    يتم تحديث قائمة بلديات التوصيل حالياً، يرجى التواصل معنا مباشرة للاستفسار عن
                    التوصيل إلى منطقتك.
                  </p>
                ) : (
                  <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {activeZones.map((zone) => (
                      <li
                        key={zone.id}
                        className="flex items-center justify-between border-b border-white/10 pb-2 text-sm"
                      >
                        <span className="font-bold text-white">{zone.municipalityName}</span>
                        <span className="font-display font-bold text-[#DFBA6B] tabular-nums">
                          {formatDzd(zone.deliveryFee)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onOrderNow}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#B98C39] px-6 py-3 text-sm font-extrabold text-[#241614] transition-colors hover:bg-[#DFBA6B] whitespace-nowrap"
                >
                  <span>اطلب الآن</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3 text-sm font-bold text-white transition-colors hover:border-[#DFBA6B] hover:text-[#DFBA6B] whitespace-nowrap"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>تتبع طلبي</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#170D0B]">
                <ResilientImage
                  src={RESTAURANT_REAL_ASSETS.deliveryPoster}
                  alt="خدمة التوصيل في مطعم ريان – سيدي إبراهيم، عنابة"
                  emptyLabel="مساحة مخصصة لصورة التوصيل"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
