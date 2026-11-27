import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatDzd,
  isValidAlgerianPhone,
} from '../lib/orderUtils';
import {
  placeCustomerOrder,
  type PlacedOrderReceipt,
} from '../lib/restaurantService';
import type { CartItem, DeliveryZone, RestaurantSettings } from '../types/restaurant';
import { ResilientImage } from './ResilientImage';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  zones: DeliveryZone[];
  settings: RestaurantSettings;
  onUpdateQuantity: (dishId: string, delta: number) => void;
  onRemoveItem: (dishId: string) => void;
  onClearCart: () => void;
  onTrackPlacedOrder: (orderNumber: string, phone: string) => void;
  onBrowseMenu: () => void;
}

export function CartCheckoutDrawer({
  isOpen,
  onClose,
  cart,
  zones,
  settings,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onTrackPlacedOrder,
  onBrowseMenu,
}: CartCheckoutDrawerProps) {
  const activeZones = useMemo(() => zones.filter((z) => z.isActive), [zones]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PlacedOrderReceipt | null>(null);
  const [copiedOrderNumber, setCopiedOrderNumber] = useState(false);

  useEffect(() => {
    if (!selectedZoneId && activeZones.length > 0) {
      setSelectedZoneId(activeZones[0].id);
    } else if (
      selectedZoneId &&
      activeZones.length > 0 &&
      !activeZones.some((z) => z.id === selectedZoneId)
    ) {
      setSelectedZoneId(activeZones[0].id);
    }
  }, [activeZones, selectedZoneId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedZone = activeZones.find((z) => z.id === selectedZoneId) || null;
  const subtotal = cart.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  const deliveryFee = selectedZone ? selectedZone.deliveryFee : 0;
  const grandTotal = subtotal + deliveryFee;

  const canAcceptOrders = settings.isDeliveryOpen && activeZones.length > 0;

  const handleSubmitOrder = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (cart.length === 0) {
      setErrorMessage('السلة فارغة. يرجى إضافة طبق واحد على الأقل.');
      return;
    }
    if (!settings.isDeliveryOpen) {
      setErrorMessage('استقبال طلبات التوصيل متوقف مؤقتاً حالياً من إدارة المطعم.');
      return;
    }
    if (!selectedZone) {
      setErrorMessage('يرجى اختيار بلدية مدعومة للتوصيل.');
      return;
    }
    if (customerName.trim().length < 2) {
      setErrorMessage('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }
    if (!isValidAlgerianPhone(customerPhone)) {
      setErrorMessage('يرجى إدخال رقم هاتف صحيح (مثال: 0699394217).');
      return;
    }
    if (address.trim().length < 4) {
      setErrorMessage('يرجى إدخال العنوان بالتفصيل ليتمكن الموصّل من الوصول إليك.');
      return;
    }

    setSubmitting(true);
    try {
      const createdReceipt = await placeCustomerOrder({
        customerName,
        customerPhone,
        zone: selectedZone,
        address,
        notes,
        items: cart.map((entry) => ({
          dishId: entry.dish.id,
          dishName: entry.dish.name,
          quantity: entry.quantity,
          unitPrice: entry.dish.price,
        })),
      });
      setReceipt(createdReceipt);
      onClearCart();
      setNotes('');
    } catch (error) {
      console.error('Order submission failed:', error);
      setErrorMessage(
        'تعذر إرسال الطلب حالياً. يرجى التأكد من توفر المنطقة والمحاولة مرة أخرى.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyOrderNumber = async (orderNumber: string) => {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopiedOrderNumber(true);
      setTimeout(() => setCopiedOrderNumber(false), 2500);
    } catch {
      setCopiedOrderNumber(false);
    }
  };

  const handleCloseDrawer = () => {
    setReceipt(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#1A0E0C]/70 backdrop-blur-xs"
      onClick={handleCloseDrawer}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-[#FFFDF9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E5DACB] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#611624]" aria-hidden="true" />
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-extrabold text-[#241614]"
            >
              {receipt ? 'تأكيد استلام الطلب' : 'سلة المشتريات وإتمام الطلب'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="إغلاق السلة"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DACB] text-[#241614] transition-colors hover:border-[#611624] hover:text-[#611624]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {receipt ? (
            /* Order Confirmation Receipt */
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-center">
                <CheckCircle2
                  className="mx-auto h-11 w-11 text-[#15803D]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 font-display text-xl font-black text-[#14532D]">
                  تم استلام طلبك بنجاح!
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#166534]">
                  شكراً لطلبك من مطعم ريان. احتفظ برقم طلبك أدناه لمتابعة حالة التحضير والتوصيل
                  مباشرة.
                </p>

                <div className="mt-5 rounded-xl border border-[#86EFAC] bg-white p-4">
                  <p className="text-xs font-bold text-[#665852]">رقم الطلب الخاص بك</p>
                  <div className="mt-1.5 flex items-center justify-center gap-3">
                    <span
                      dir="ltr"
                      className="font-display text-2xl font-black tracking-wider text-[#611624] tabular-nums"
                    >
                      {receipt.orderNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyOrderNumber(receipt.orderNumber)}
                      aria-label="نسخ رقم الطلب"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DACB] px-3 text-xs font-bold text-[#241614] hover:border-[#611624] hover:text-[#611624]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copiedOrderNumber ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Receipt Summary */}
              <div className="rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] p-5 space-y-3">
                <h4 className="font-display text-base font-extrabold text-[#241614]">
                  ملخص الطلب
                </h4>
                <div className="space-y-1.5 text-sm text-[#4A3B36]">
                  <p>
                    <strong className="text-[#241614]">الاسم:</strong> {receipt.customerName}
                  </p>
                  <p>
                    <strong className="text-[#241614]">الهاتف:</strong>{' '}
                    <span dir="ltr" className="tabular-nums">
                      {receipt.customerPhone}
                    </span>
                  </p>
                  <p>
                    <strong className="text-[#241614]">البلدية:</strong> {receipt.municipalityName}
                  </p>
                  <p>
                    <strong className="text-[#241614]">العنوان:</strong> {receipt.address}
                  </p>
                </div>

                <ul className="divide-y divide-[#E5DACB] border-t border-[#E5DACB] pt-3 text-sm">
                  {receipt.items.map((item) => (
                    <li key={item.dishId} className="flex items-center justify-between py-2">
                      <span>
                        {item.dishName}{' '}
                        <span className="text-xs font-bold text-[#665852] tabular-nums">
                          × {item.quantity}
                        </span>
                      </span>
                      <span className="font-bold text-[#241614] tabular-nums">
                        {formatDzd(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-1.5 border-t border-[#E5DACB] pt-3 text-sm">
                  <div className="flex justify-between text-[#665852]">
                    <span>مجموع الأطباق</span>
                    <span className="tabular-nums">{formatDzd(receipt.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#665852]">
                    <span>رسوم التوصيل ({receipt.municipalityName})</span>
                    <span className="tabular-nums">{formatDzd(receipt.deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between pt-2 font-display text-base font-black text-[#611624]">
                    <span>المبلغ الإجمالي</span>
                    <span className="tabular-nums">{formatDzd(receipt.total)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const ordNum = receipt.orderNumber;
                    const phone = receipt.customerPhone;
                    setReceipt(null);
                    onClose();
                    onTrackPlacedOrder(ordNum, phone);
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#611624] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
                >
                  تتبع حالة طلبي الآن
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[#DFD2BE] bg-white px-6 py-2.5 text-sm font-bold text-[#241614] hover:border-[#611624]"
                >
                  العودة إلى الموقع
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            /* Empty Cart */
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F6F1E9] text-[#611624]">
                <ShoppingBag className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-xl font-extrabold text-[#241614]">
                سلة المشتريات فارغة
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#665852]">
                تصفح قائمة مطعم ريان وأضف أطباقك المفضلة لإتمام الطلب بسهولة.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseMenu();
                }}
                className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#611624] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
              >
                اكتشف قائمة الطعام
              </button>
            </div>
          ) : (
            /* Populated Cart + Guest Checkout Form */
            <div className="space-y-7">
              {/* Cart Items */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-extrabold text-[#241614]">
                    الأطباق المختارة ({cart.reduce((s, i) => s + i.quantity, 0)})
                  </h3>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs font-bold text-[#B91C1C] hover:underline"
                  >
                    إفراغ السلة
                  </button>
                </div>

                <ul className="mt-3 divide-y divide-[#EFE7DA] rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] px-4">
                  {cart.map(({ dish, quantity }) => (
                    <li key={dish.id} className="flex items-center gap-3.5 py-3.5">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#EFE7DA]">
                        <ResilientImage
                          src={dish.imageUrl}
                          alt={dish.name}
                          emptyLabel="طبق"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-extrabold text-[#241614]">
                          {dish.name}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#611624] tabular-nums">
                          {formatDzd(dish.price * quantity)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(dish.id, 1)}
                          aria-label={`زيادة كمية ${dish.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DFD2BE] bg-white text-[#241614] hover:border-[#611624]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-display text-sm font-bold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(dish.id, -1)}
                          aria-label={`إنقاص كمية ${dish.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DFD2BE] bg-white text-[#241614] hover:border-[#611624]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(dish.id)}
                          aria-label={`إزالة ${dish.name}`}
                          className="mr-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8E7F78] hover:bg-red-50 hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Delivery Availability Notice */}
              {!canAcceptOrders && (
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-sm leading-relaxed text-[#92400E]">
                  {!settings.isDeliveryOpen
                    ? 'استقبال طلبات التوصيل متوقف مؤقتاً حالياً من إدارة مطعم ريان.'
                    : 'خدمة التوصيل قيد التحديث حالياً. يرجى المحاولة بعد قليل أو التواصل معنا مباشرة.'}
                </div>
              )}

              {/* Guest Checkout Form */}
              <form onSubmit={handleSubmitOrder} className="space-y-4">
                <h3 className="font-display text-base font-extrabold text-[#241614]">
                  معلومات التوصيل (الطلب المباشر دون حساب)
                </h3>

                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-bold text-[#3A2B27]">
                    الاسم الكامل *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: محمد بن علي"
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#DFD2BE] bg-white px-4 py-2.5 text-sm text-[#241614] focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-bold text-[#3A2B27]">
                    رقم الهاتف *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    dir="ltr"
                    required
                    maxLength={24}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="06XXXXXXXX"
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#DFD2BE] bg-white px-4 py-2.5 text-left text-sm text-[#241614] focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-municipality"
                    className="block text-xs font-bold text-[#3A2B27]"
                  >
                    البلدية (ولاية عنابة) *
                  </label>
                  <div className="relative mt-1.5">
                    <MapPin
                      className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#B98C39]"
                      aria-hidden="true"
                    />
                    <select
                      id="checkout-municipality"
                      required
                      disabled={!canAcceptOrders}
                      value={selectedZoneId}
                      onChange={(e) => setSelectedZoneId(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-[#DFD2BE] bg-white py-2.5 pr-10 pl-4 text-sm font-medium text-[#241614] focus:border-[#611624] focus:outline-none disabled:bg-[#F3ECE2]"
                    >
                      {activeZones.length === 0 ? (
                        <option value="">لا توجد بلديات مفعّلة للتوصيل حالياً</option>
                      ) : (
                        activeZones.map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.municipalityName} — التوصيل: {formatDzd(zone.deliveryFee)}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-bold text-[#3A2B27]"
                  >
                    العنوان بالتفصيل *
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    maxLength={300}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الحي، الشارع، رقم العمارة أو معلم قريب..."
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#DFD2BE] bg-white px-4 py-2.5 text-sm text-[#241614] focus:border-[#611624] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-notes" className="block text-xs font-bold text-[#3A2B27]">
                    ملاحظات إضافية (اختياري)
                  </label>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    maxLength={400}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: بدون حار، الاتصال عند الوصول..."
                    className="mt-1.5 w-full rounded-xl border border-[#DFD2BE] bg-white px-4 py-2.5 text-sm text-[#241614] focus:border-[#611624] focus:outline-none"
                  />
                </div>

                {/* Totals Breakdown */}
                <div className="space-y-2 rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] p-4 text-sm">
                  <div className="flex justify-between text-[#665852]">
                    <span>مجموع الأطباق</span>
                    <span className="font-bold text-[#241614] tabular-nums">
                      {formatDzd(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#665852]">
                    <span>
                      رسوم التوصيل {selectedZone ? `(${selectedZone.municipalityName})` : ''}
                    </span>
                    <span className="font-bold text-[#241614] tabular-nums">
                      {selectedZone ? formatDzd(deliveryFee) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#DFD2BE] pt-2.5 font-display text-lg font-black text-[#611624]">
                    <span>المبلغ الإجمالي</span>
                    <span className="tabular-nums">{formatDzd(grandTotal)}</span>
                  </div>
                  <p className="text-xs text-[#665852]">الدفع نقداً عند الاستلام.</p>
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#B91C1C]"
                  >
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || !canAcceptOrders}
                  className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#611624] px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-[#450D17] disabled:cursor-not-allowed disabled:bg-[#CBBBA4] disabled:text-[#584A44]"
                >
                  {submitting ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب الآن'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
