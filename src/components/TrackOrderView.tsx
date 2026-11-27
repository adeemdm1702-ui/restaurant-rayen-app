import { useEffect, useState, type FormEvent } from 'react';
import { Check, Clock, PackageSearch, ShieldCheck, XCircle } from 'lucide-react';
import {
  computeTrackingKey,
  formatArabicDateTime,
  formatDzd,
  isValidAlgerianPhone,
} from '../lib/orderUtils';
import { subscribeOrderTracking } from '../lib/restaurantService';
import {
  ORDER_PROGRESS_STEPS,
  ORDER_STATUS_META,
  type OrderTracking,
} from '../types/restaurant';

interface TrackOrderViewProps {
  initialOrderNumber?: string;
  initialPhone?: string;
}

export function TrackOrderView({ initialOrderNumber = '', initialPhone = '' }: TrackOrderViewProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState(initialPhone);
  const [activeTrackingKey, setActiveTrackingKey] = useState<string | null>(null);
  const [trackingData, setTrackingData] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialOrderNumber && initialPhone) {
      setOrderNumber(initialOrderNumber);
      setPhone(initialPhone);
      void startTracking(initialOrderNumber, initialPhone);
    }
  }, [initialOrderNumber, initialPhone]);

  useEffect(() => {
    if (!activeTrackingKey) return;
    setLoading(true);
    const unsubscribe = subscribeOrderTracking(
      activeTrackingKey,
      (data) => {
        setTrackingData(data);
        setLoading(false);
        setHasSearched(true);
      },
      () => {
        setTrackingData(null);
        setLoading(false);
        setHasSearched(true);
        setErrorMessage('تعذر الاتصال بخدمة التتبع حالياً. يرجى المحاولة مجدداً.');
      }
    );
    return () => unsubscribe();
  }, [activeTrackingKey]);

  async function startTracking(ordNum: string, ph: string) {
    setErrorMessage(null);
    const cleanOrder = ordNum.trim().toUpperCase();
    if (cleanOrder.length < 6) {
      setErrorMessage('يرجى إدخال رقم الطلب بشكل صحيح (مثال: RYN-261127-AB12C).');
      return;
    }
    if (!isValidAlgerianPhone(ph)) {
      setErrorMessage('يرجى إدخال رقم الهاتف الذي استعملته عند تقديم الطلب.');
      return;
    }
    const key = await computeTrackingKey(cleanOrder, ph);
    setActiveTrackingKey(key);
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void startTracking(orderNumber, phone);
  };

  const currentMeta = trackingData ? ORDER_STATUS_META[trackingData.status] : null;
  const isCancelled = trackingData?.status === 'cancelled';

  return (
    <section className="min-h-[75vh] bg-[#F6F1E9] py-10 sm:py-16">
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-bold text-[#B98C39]">متابعة فورية لحالة الطلب</p>
          <h1 className="mt-2 font-display text-3xl font-black text-[#241614] sm:text-4xl">
            تتبع <span className="text-[#611624]">طلبي</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#665852] sm:text-base">
            أدخل رقم الطلب ورقم الهاتف المستخدم عند الطلب لمعرفة المرحلة الحالية وتحديثاتها لحظة
            بلحظة.
          </p>
        </div>

        {/* Secure Lookup Form (Requires BOTH Order Number + Phone) */}
        <form
          onSubmit={handleSubmit}
          className="mt-8 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="track-order-num" className="block text-sm font-bold text-[#241614]">
                رقم الطلب *
              </label>
              <input
                id="track-order-num"
                type="text"
                dir="ltr"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="RYN-261127-XXXXX"
                className="mt-2 min-h-[48px] w-full rounded-xl border border-[#DFD2BE] bg-white px-4 py-3 text-left text-sm font-bold uppercase text-[#241614] focus:border-[#611624] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="track-phone" className="block text-sm font-bold text-[#241614]">
                رقم الهاتف *
              </label>
              <input
                id="track-phone"
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="06XXXXXXXX"
                className="mt-2 min-h-[48px] w-full rounded-xl border border-[#DFD2BE] bg-white px-4 py-3 text-left text-sm font-bold text-[#241614] focus:border-[#611624] focus:outline-none"
              />
            </div>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#B91C1C]"
            >
              {errorMessage}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-[#665852]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#B98C39]" aria-hidden="true" />
              <span>معلوماتك محمية؛ لا يمكن عرض الطلب إلا بمطابقة رقم الطلب والهاتف معاً.</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[#450D17] whitespace-nowrap shrink-0"
            >
              <PackageSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loading ? 'جاري البحث...' : 'عرض حالة الطلب'}</span>
            </button>
          </div>
        </form>

        {/* Tracking Result */}
        {loading && (
          <div className="mt-8 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-10 text-center">
            <Clock className="mx-auto h-8 w-8 animate-spin text-[#B98C39]" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-[#665852]">
              جاري التحقق من حالة طلبك...
            </p>
          </div>
        )}

        {!loading && hasSearched && !trackingData && !errorMessage && (
          <div className="mt-8 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-8 text-center">
            <h2 className="font-display text-lg font-extrabold text-[#241614]">
              لم يتم العثور على طلب مطابق
            </h2>
            <p className="mt-2 text-sm text-[#665852]">
              تأكد من إدخال رقم الطلب ورقم الهاتف بدقة كما استعملتهما عند تقديم الطلب.
            </p>
          </div>
        )}

        {!loading && trackingData && currentMeta && (
          <div className="mt-8 space-y-6 rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-6 sm:p-8">
            {/* Top Status Summary */}
            <div className="flex flex-col gap-4 border-b border-[#EFE7DA] pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#8A6728]">رقم الطلب</p>
                <p
                  dir="ltr"
                  className="mt-1 font-display text-2xl font-black text-[#241614] tabular-nums"
                >
                  {trackingData.orderNumber}
                </p>
                <p className="mt-1 text-xs text-[#665852]">
                  آخر تحديث:{' '}
                  {formatArabicDateTime(trackingData.updatedAt ? trackingData.updatedAt.toDate() : null)}
                </p>
              </div>

              <div className={`rounded-xl border px-4 py-3 text-right ${currentMeta.toneClass}`}>
                <p className="text-xs font-medium opacity-80">الحالة الحالية</p>
                <p className="mt-0.5 font-display text-lg font-black">{currentMeta.label}</p>
              </div>
            </div>

            <p className="text-sm font-medium leading-relaxed text-[#4A3B36]">
              {currentMeta.shortDescription}
            </p>

            {trackingData.statusNote && (
              <div className="rounded-xl border border-[#DFD2BE] bg-[#FAF6F0] px-4 py-3 text-sm text-[#241614]">
                <strong className="font-display text-[#611624]">ملاحظة من إدارة المطعم: </strong>
                <span>{trackingData.statusNote}</span>
              </div>
            )}

            {/* Visual 6-Stage Progress Stepper or Cancelled State */}
            {isCancelled ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-[#B91C1C]">
                <XCircle className="h-7 w-7 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-display text-base font-extrabold">تم إلغاء الطلب</p>
                  <p className="mt-0.5 text-sm">
                    نعتذر عن إلغاء هذا الطلب. يمكنك التواصل مع المطعم أو تقديم طلب جديد في أي وقت.
                  </p>
                </div>
              </div>
            ) : (
              <div className="pt-2">
                <h2 className="font-display text-base font-extrabold text-[#241614]">
                  مراحل تجهيز وتوصيل الطلب
                </h2>
                <ol className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {ORDER_PROGRESS_STEPS.map((stepKey, idx) => {
                    const stepMeta = ORDER_STATUS_META[stepKey];
                    const isCompleted = idx < currentMeta.stepIndex;
                    const isCurrent = idx === currentMeta.stepIndex;

                    return (
                      <li
                        key={stepKey}
                        className={`flex items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                          isCurrent
                            ? 'border-[#611624] bg-[#FAF3F4]'
                            : isCompleted
                            ? 'border-[#D7E6DA] bg-[#F5FBF6]'
                            : 'border-[#ECE3D6] bg-[#FCF9F4]'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-xs font-black tabular-nums ${
                            isCurrent
                              ? 'bg-[#611624] text-white'
                              : isCompleted
                              ? 'bg-[#15803D] text-white'
                              : 'border border-[#D5C7B4] bg-white text-[#7A6D66]'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <div>
                          <p
                            className={`font-display text-sm font-extrabold ${
                              isCurrent
                                ? 'text-[#611624]'
                                : isCompleted
                                ? 'text-[#14532D]'
                                : 'text-[#7A6D66]'
                            }`}
                          >
                            {stepMeta.label}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#665852]">
                            {isCurrent
                              ? 'المرحلة الحالية'
                              : isCompleted
                              ? 'مكتملة'
                              : 'قادمة'}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {/* Non-PII Order Summary */}
            <div className="border-t border-[#EFE7DA] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-[#241614]">
                  تفاصيل الطلب
                </h3>
                <span className="text-xs font-bold text-[#665852]">
                  بلدية التوصيل: {trackingData.municipalityName}
                </span>
              </div>

              <ul className="mt-3 divide-y divide-[#EFE7DA] text-sm">
                {trackingData.items.map((item, idx) => (
                  <li
                    key={`${item.dishId}-${idx}`}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="text-[#241614]">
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

              <div className="mt-3 space-y-1.5 border-t border-[#EFE7DA] pt-3 text-sm">
                <div className="flex justify-between text-[#665852]">
                  <span>مجموع الأطباق</span>
                  <span className="tabular-nums">{formatDzd(trackingData.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#665852]">
                  <span>رسوم التوصيل</span>
                  <span className="tabular-nums">{formatDzd(trackingData.deliveryFee)}</span>
                </div>
                <div className="flex justify-between pt-1.5 font-display text-base font-black text-[#611624]">
                  <span>المبلغ الإجمالي</span>
                  <span className="tabular-nums">{formatDzd(trackingData.total)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
