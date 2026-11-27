import { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import { formatDzd } from '../lib/orderUtils';
import type { CartItem, Category, Dish } from '../types/restaurant';
import { ResilientImage } from './ResilientImage';
import type { AdminTab } from './AdminDashboard';

interface MenuViewProps {
  categories: Category[];
  dishes: Dish[];
  loading: boolean;
  isAdmin: boolean;
  cart: CartItem[];
  onAddToCart: (dish: Dish) => void;
  onUpdateQuantity: (dishId: string, delta: number) => void;
  onOpenCart: () => void;
  onOpenAdminTab: (tab: AdminTab) => void;
}

export function MenuView({
  categories,
  dishes,
  loading,
  isAdmin,
  cart,
  onAddToCart,
  onUpdateQuantity,
  onOpenCart,
  onOpenAdminTab,
}: MenuViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideUnavailable, setHideUnavailable] = useState(false);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((item) => map.set(item.dish.id, item.quantity));
    return map;
  }, [cart]);

  const visibleDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((dish) => {
      // Respect admin's per-dish hideWhenUnavailable setting
      if (!dish.isAvailable && dish.hideWhenUnavailable) return false;
      // Respect customer's hideUnavailable toggle
      if (hideUnavailable && !dish.isAvailable) return false;
      // Category filter
      if (selectedCategoryId !== 'all' && dish.categoryId !== selectedCategoryId) return false;
      // Search filter
      if (q) {
        const matchName = dish.name.toLowerCase().includes(q);
        const matchDesc = dish.description.toLowerCase().includes(q);
        const catName = (categoryNameMap.get(dish.categoryId) || '').toLowerCase();
        return matchName || matchDesc || catName.includes(q);
      }
      return true;
    });
  }, [dishes, hideUnavailable, selectedCategoryId, searchQuery, categoryNameMap]);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);

  return (
    <section className="min-h-[75vh] bg-[#F6F1E9] py-10 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold text-[#B98C39]">مطعم ريان – سيدي إبراهيم، عنابة</p>
            <h1 className="mt-2 font-display text-3xl font-black text-[#241614] sm:text-4xl">
              قائمة <span className="text-[#611624]">الطعام</span>
            </h1>
            <p className="mt-2 text-sm text-[#665852] sm:text-base">
              تصفّح أطباقنا حسب الصنف، أضف ما يناسبك إلى السلة، وأكّد طلبك مباشرة دون الحاجة لحساب.
            </p>
          </div>

          {/* Search & Availability Filter */}
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#857770]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن طبق..."
                aria-label="البحث عن طبق"
                className="min-h-[46px] w-full rounded-xl border border-[#DFD2BE] bg-[#FFFDF9] py-2.5 pr-10 pl-4 text-sm text-[#241614] placeholder:text-[#8E7F78] focus:border-[#611624] focus:outline-none"
              />
            </div>

            <label className="inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#DFD2BE] bg-[#FFFDF9] px-4 py-2 text-sm font-bold text-[#3A2B27] whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={hideUnavailable}
                onChange={(e) => setHideUnavailable(e.target.checked)}
                className="h-4 w-4 accent-[#611624]"
              />
              <span>المتوفر فقط</span>
            </label>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenAdminTab('menu')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>إضافة طبق</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        {activeCategories.length > 0 && (
          <div
            role="tablist"
            aria-label="أصناف الطعام"
            className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === 'all'}
              onClick={() => setSelectedCategoryId('all')}
              className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                selectedCategoryId === 'all'
                  ? 'bg-[#611624] text-white'
                  : 'border border-[#DFD2BE] bg-[#FFFDF9] text-[#4A3B36] hover:border-[#611624] hover:text-[#611624]'
              }`}
            >
              جميع الأصناف
            </button>
            {activeCategories.map((category) => {
              const isActive = selectedCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategoryId(category.id)}
                  className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#611624] text-white'
                      : 'border border-[#DFD2BE] bg-[#FFFDF9] text-[#4A3B36] hover:border-[#611624] hover:text-[#611624]'
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Dishes Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-[#E5DACB] bg-[#FFFDF9]"
              />
            ))}
          </div>
        ) : dishes.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-10 text-center">
            <h2 className="font-display text-xl font-extrabold text-[#241614]">
              لا توجد أطباق مضافة في القائمة حالياً
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#665852]">
              نعمل على تحديث قائمة الطعام بأطباقنا اليومية الطازجة، يرجى العودة بعد قليل أو
              التواصل معنا مباشرة.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenAdminTab('menu')}
                className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>إضافة طبق جديد</span>
              </button>
            )}
          </div>
        ) : visibleDishes.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-10 text-center">
            <p className="font-display text-lg font-extrabold text-[#241614]">
              لم يتم العثور على أطباق مطابقة لبحثك
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
                setHideUnavailable(false);
              }}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#611624] px-5 py-2 text-sm font-bold text-[#611624] hover:bg-[#611624] hover:text-white"
            >
              إظهار جميع الأطباق
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDishes.map((dish) => {
              const qtyInCart = cartQtyMap.get(dish.id) || 0;
              const categoryName = categoryNameMap.get(dish.categoryId);

              return (
                <article
                  key={dish.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-[#FFFDF9] transition-colors ${
                    dish.isAvailable
                      ? 'border-[#E5DACB] hover:border-[#C7B398]'
                      : 'border-[#E5DACB] opacity-80'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFE7DA]">
                    <ResilientImage
                      src={dish.imageUrl}
                      alt={dish.name}
                      emptyLabel="صورة الطبق قريباً"
                      className={`h-full w-full object-cover ${
                        dish.isAvailable ? '' : 'grayscale-[45%]'
                      }`}
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    {/* Unboxed Metadata: Category · Availability */}
                    <div className="flex items-center gap-2 text-xs font-bold">
                      {categoryName && (
                        <>
                          <span className="text-[#8A6728]">{categoryName}</span>
                          <span aria-hidden="true" className="text-[#CBBBA4]">·</span>
                        </>
                      )}
                      <span className={dish.isAvailable ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                        {dish.isAvailable ? 'متوفر الآن' : 'غير متاح حالياً'}
                      </span>
                    </div>

                    <div className="mt-2 flex items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-extrabold leading-snug text-[#241614]">
                        {dish.name}
                      </h2>
                      <span className="font-display text-base font-black text-[#611624] whitespace-nowrap tabular-nums">
                        {formatDzd(dish.price)}
                      </span>
                    </div>

                    {dish.description && (
                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#665852]">
                        {dish.description}
                      </p>
                    )}

                    <div className="mt-5 pt-3 border-t border-[#EFE7DA]">
                      {!dish.isAvailable ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-[44px] w-full cursor-not-allowed rounded-xl bg-[#EAE2D6] px-4 py-2.5 text-sm font-bold text-[#7A6D66]"
                        >
                          غير متوفر للطلب حالياً
                        </button>
                      ) : qtyInCart === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(dish)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#611624] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
                        >
                          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>أضف إلى السلة</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#611624] bg-[#FAF4F5] p-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(dish.id, 1)}
                            aria-label={`زيادة كمية ${dish.name}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#611624] text-white transition-colors hover:bg-[#450D17]"
                          >
                            <Plus className="h-4 w-4" />
                          </button>

                          <div className="text-center">
                            <span className="font-display text-base font-black text-[#611624] tabular-nums">
                              {qtyInCart}
                            </span>
                            <span className="mr-1.5 text-xs font-bold text-[#665852]">
                              في السلة
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(dish.id, -1)}
                            aria-label={`إنقاص كمية ${dish.name}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8C5C9] bg-white text-[#611624] transition-colors hover:bg-[#611624] hover:text-white"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Inline Cart Action Bar (non-fixed so mobile sticky cap is strictly respected) */}
        {cartItemCount > 0 && (
          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#DFBA6B] bg-[#241614] p-5 text-white sm:flex-row sm:px-7">
            <div className="flex items-center gap-3">
              <ShoppingBag className="h-6 w-6 text-[#DFBA6B] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-display text-base font-bold">
                  لديك <span className="text-[#DFBA6B] tabular-nums">{cartItemCount}</span> أصناف في السلة
                </p>
                <p className="text-xs text-[#D5C9BC] tabular-nums">
                  المجموع قبل التوصيل: {formatDzd(cartSubtotal)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#B98C39] px-7 py-2.5 text-sm font-extrabold text-[#241614] transition-colors hover:bg-[#DFBA6B] sm:w-auto whitespace-nowrap"
            >
              مراجعة السلة وإتمام الطلب
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
