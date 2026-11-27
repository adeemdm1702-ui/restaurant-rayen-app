import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  computeTrackingKey,
  generateDocId,
  generateOrderNumber,
  normalizePhone,
} from './orderUtils';
import {
  DEFAULT_RESTAURANT_SETTINGS,
  type Category,
  type DeliveryZone,
  type Dish,
  type Order,
  type OrderItem,
  type OrderStatus,
  type OrderTracking,
  type RestaurantSettings,
  type Testimonial,
} from '../types/restaurant';

// ---------------------------------------------------------------------------
// Subscriptions (Live Real-Time Firestore Listeners)
// ---------------------------------------------------------------------------

export function subscribeCategories(
  onData: (categories: Category[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'categories';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Category[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Category, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeDishes(
  onData: (dishes: Dish[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'dishes';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Dish[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Dish, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeDeliveryZones(
  onData: (zones: DeliveryZone[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'delivery_zones';
  const q = query(collection(db, path), orderBy('municipalityName', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: DeliveryZone[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DeliveryZone, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeRestaurantSettings(
  onData: (settings: RestaurantSettings) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'settings/restaurant';
  return onSnapshot(
    doc(db, 'settings', 'restaurant'),
    (snapshot) => {
      if (snapshot.exists()) {
        onData({
          ...DEFAULT_RESTAURANT_SETTINGS,
          ...(snapshot.data() as Partial<RestaurantSettings>),
        });
      } else {
        onData(DEFAULT_RESTAURANT_SETTINGS);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeAdminOrders(
  onData: (orders: Order[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Order[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeOrderTracking(
  trackingKey: string,
  onData: (tracking: OrderTracking | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = `order_tracking/${trackingKey}`;
  return onSnapshot(
    doc(db, 'order_tracking', trackingKey),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData({
        id: snapshot.id,
        ...(snapshot.data() as Omit<OrderTracking, 'id'>),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export async function checkIsAdminUser(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Customer Order Placement (Atomic Batch: orders + order_tracking)
// ---------------------------------------------------------------------------

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  zone: DeliveryZone;
  address: string;
  notes: string;
  items: OrderItem[];
}

export interface PlacedOrderReceipt {
  orderId: string;
  orderNumber: string;
  trackingKey: string;
  customerName: string;
  customerPhone: string;
  municipalityName: string;
  address: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export async function placeCustomerOrder(input: PlaceOrderInput): Promise<PlacedOrderReceipt> {
  const orderId = generateDocId('ord');
  const orderNumber = generateOrderNumber();
  const normalizedPhone = normalizePhone(input.customerPhone);
  const trackingKey = await computeTrackingKey(orderNumber, normalizedPhone);

  const sanitizedItems: OrderItem[] = input.items.slice(0, 30).map((item) => ({
    dishId: item.dishId.slice(0, 128),
    dishName: item.dishName.trim().slice(0, 80),
    quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
    unitPrice: Math.round(item.unitPrice),
  }));

  const subtotal = sanitizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = Math.round(input.zone.deliveryFee);
  const total = subtotal + deliveryFee;

  const now = serverTimestamp();

  const orderPayload = {
    orderNumber,
    trackingKey,
    customerName: input.customerName.trim().slice(0, 80),
    customerPhone: input.customerPhone.trim().slice(0, 24),
    normalizedPhone: normalizedPhone.slice(0, 20),
    municipalityId: input.zone.id,
    municipalityName: input.zone.municipalityName.trim().slice(0, 80),
    address: input.address.trim().slice(0, 300),
    notes: input.notes.trim().slice(0, 400),
    items: sanitizedItems,
    subtotal,
    deliveryFee,
    total,
    status: 'received' as OrderStatus,
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  };

  const trackingPayload = {
    orderId,
    orderNumber,
    municipalityName: input.zone.municipalityName.trim().slice(0, 80),
    items: sanitizedItems,
    subtotal,
    deliveryFee,
    total,
    status: 'received' as OrderStatus,
    statusNote: '',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', orderId), orderPayload);
  batch.set(doc(db, 'order_tracking', trackingKey), trackingPayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  return {
    orderId,
    orderNumber,
    trackingKey,
    customerName: orderPayload.customerName,
    customerPhone: orderPayload.customerPhone,
    municipalityName: orderPayload.municipalityName,
    address: orderPayload.address,
    notes: orderPayload.notes,
    items: sanitizedItems,
    subtotal,
    deliveryFee,
    total,
  };
}

// ---------------------------------------------------------------------------
// Admin Order Management (Atomic Status Sync)
// ---------------------------------------------------------------------------

export async function updateOrderStatus(
  order: Order,
  newStatus: OrderStatus,
  adminNote: string
): Promise<void> {
  const cleanNote = adminNote.trim().slice(0, 250);
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.update(doc(db, 'orders', order.id), {
    status: newStatus,
    adminNote: cleanNote,
    updatedAt: now,
  });

  batch.update(doc(db, 'order_tracking', order.trackingKey), {
    status: newStatus,
    statusNote: cleanNote,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Categories CRUD
// ---------------------------------------------------------------------------

export async function createCategory(data: {
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}): Promise<string> {
  const id = generateDocId('cat');
  const now = serverTimestamp();
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      name: data.name.trim().slice(0, 60),
      description: data.description.trim().slice(0, 200),
      sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder))),
      isActive: data.isActive,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  id: string,
  data: {
    name: string;
    description: string;
    sortOrder: number;
    isActive: boolean;
  }
): Promise<void> {
  const path = `categories/${id}`;
  try {
    await updateDoc(doc(db, 'categories', id), {
      name: data.name.trim().slice(0, 60),
      description: data.description.trim().slice(0, 200),
      sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder))),
      isActive: data.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Dishes CRUD
// ---------------------------------------------------------------------------

export async function createDish(data: {
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  hideWhenUnavailable: boolean;
  featured: boolean;
}): Promise<string> {
  const id = generateDocId('dish');
  const now = serverTimestamp();
  const path = `dishes/${id}`;
  try {
    await setDoc(doc(db, 'dishes', id), {
      categoryId: data.categoryId,
      name: data.name.trim().slice(0, 80),
      description: data.description.trim().slice(0, 350),
      price: Math.max(1, Math.min(1000000, Math.round(data.price))),
      imageUrl: data.imageUrl.trim().slice(0, 120000),
      isAvailable: data.isAvailable,
      hideWhenUnavailable: data.hideWhenUnavailable,
      featured: data.featured,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDish(
  id: string,
  data: {
    categoryId: string;
    name: string;
    description: string;
    price: number;
    imageUrl: string;
    isAvailable: boolean;
    hideWhenUnavailable: boolean;
    featured: boolean;
  }
): Promise<void> {
  const path = `dishes/${id}`;
  try {
    await updateDoc(doc(db, 'dishes', id), {
      categoryId: data.categoryId,
      name: data.name.trim().slice(0, 80),
      description: data.description.trim().slice(0, 350),
      price: Math.max(1, Math.min(1000000, Math.round(data.price))),
      imageUrl: data.imageUrl.trim().slice(0, 120000),
      isAvailable: data.isAvailable,
      hideWhenUnavailable: data.hideWhenUnavailable,
      featured: data.featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeDish(id: string): Promise<void> {
  const path = `dishes/${id}`;
  try {
    await deleteDoc(doc(db, 'dishes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Delivery Zones CRUD
// ---------------------------------------------------------------------------

export async function createDeliveryZone(data: {
  municipalityName: string;
  deliveryFee: number;
  isActive: boolean;
  estimatedMinutes: string;
}): Promise<string> {
  const id = generateDocId('zone');
  const now = serverTimestamp();
  const path = `delivery_zones/${id}`;
  try {
    await setDoc(doc(db, 'delivery_zones', id), {
      municipalityName: data.municipalityName.trim().slice(0, 80),
      deliveryFee: Math.max(0, Math.min(100000, Math.round(data.deliveryFee))),
      isActive: data.isActive,
      estimatedMinutes: data.estimatedMinutes.trim().slice(0, 40),
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDeliveryZone(
  id: string,
  data: {
    municipalityName: string;
    deliveryFee: number;
    isActive: boolean;
    estimatedMinutes: string;
  }
): Promise<void> {
  const path = `delivery_zones/${id}`;
  try {
    await updateDoc(doc(db, 'delivery_zones', id), {
      municipalityName: data.municipalityName.trim().slice(0, 80),
      deliveryFee: Math.max(0, Math.min(100000, Math.round(data.deliveryFee))),
      isActive: data.isActive,
      estimatedMinutes: data.estimatedMinutes.trim().slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeDeliveryZone(id: string): Promise<void> {
  const path = `delivery_zones/${id}`;
  try {
    await deleteDoc(doc(db, 'delivery_zones', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Restaurant Settings
// ---------------------------------------------------------------------------

export async function saveRestaurantSettings(data: {
  isDeliveryOpen: boolean;
  openingHours: string;
  phonePrimary: string;
  phoneWhatsapp: string;
  announcement: string;
  galleryImages: string[];
}): Promise<void> {
  const path = 'settings/restaurant';
  try {
    await setDoc(doc(db, 'settings', 'restaurant'), {
      isDeliveryOpen: data.isDeliveryOpen,
      openingHours: data.openingHours.trim().slice(0, 120),
      phonePrimary: data.phonePrimary.trim().slice(0, 30),
      phoneWhatsapp: data.phoneWhatsapp.trim().slice(0, 30),
      announcement: data.announcement.trim().slice(0, 220),
      galleryImages: data.galleryImages
        .map((url) => url.trim())
        .filter(Boolean)
        .slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Customer Testimonials (Published Public Read + Admin Full CRUD)
// ---------------------------------------------------------------------------

export function subscribePublishedTestimonials(
  onData: (testimonials: Testimonial[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'testimonials';
  const q = query(collection(db, path), where('isPublished', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Testimonial[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Testimonial, 'id'>),
        }))
        .sort((a, b) => {
          const ta = a.createdAt ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeAdminTestimonials(
  onData: (testimonials: Testimonial[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'testimonials';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Testimonial[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Testimonial, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export async function createTestimonial(data: {
  customerName: string;
  customerArea: string;
  dishOrdered: string;
  rating: number;
  comment: string;
  isPublished: boolean;
}): Promise<string> {
  const id = generateDocId('rev');
  const now = serverTimestamp();
  const path = `testimonials/${id}`;
  try {
    await setDoc(doc(db, 'testimonials', id), {
      customerName: data.customerName.trim().slice(0, 60),
      customerArea: data.customerArea.trim().slice(0, 60),
      dishOrdered: data.dishOrdered.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(data.rating))),
      comment: data.comment.trim().slice(0, 450),
      isPublished: data.isPublished,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTestimonial(
  id: string,
  data: {
    customerName: string;
    customerArea: string;
    dishOrdered: string;
    rating: number;
    comment: string;
    isPublished: boolean;
  }
): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await updateDoc(doc(db, 'testimonials', id), {
      customerName: data.customerName.trim().slice(0, 60),
      customerArea: data.customerArea.trim().slice(0, 60),
      dishOrdered: data.dishOrdered.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(data.rating))),
      comment: data.comment.trim().slice(0, 450),
      isPublished: data.isPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTestimonial(id: string): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
