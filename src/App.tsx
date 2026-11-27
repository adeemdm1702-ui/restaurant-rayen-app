import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { MenuView } from './components/MenuView';
import { Navbar, type AppView } from './components/Navbar';
import { OfflineNotice } from './components/OfflineNotice';
import { SplashScreen } from './components/SplashScreen';
import { TrackOrderView } from './components/TrackOrderView';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL } from './lib/firebase';
import {
  checkIsAdminUser,
  subscribeCategories,
  subscribeDeliveryZones,
  subscribeDishes,
  subscribePublishedTestimonials,
  subscribeRestaurantSettings,
} from './lib/restaurantService';
import {
  DEFAULT_RESTAURANT_SETTINGS,
  type CartItem,
  type Category,
  type DeliveryZone,
  type Dish,
  type RestaurantSettings,
  type Testimonial,
} from './types/restaurant';

function parseViewFromLocation(): AppView {
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  if (hash === 'menu' || hash === 'track' || hash === 'admin') {
    return hash;
  }
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (pathname.endsWith('/admin')) {
    return 'admin';
  }
  const params = new URLSearchParams(window.location.search);
  if (params.has('admin')) {
    return 'admin';
  }
  return 'home';
}

function RestaurantRayanApp() {
  const [activeView, setActiveView] = useState<AppView>(() => parseViewFromLocation());
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('overview');
  const [isAdmin, setIsAdmin] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_RESTAURANT_SETTINGS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [trackingPrefill, setTrackingPrefill] = useState<{
    orderNumber: string;
    phone: string;
  }>({ orderNumber: '', phone: '' });

  // Observe Firebase Auth state to reveal admin-only UI strictly to verified admins
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser || !currentUser.emailVerified) {
        setIsAdmin(false);
        return;
      }
      if (currentUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        return;
      }
      const inRegistry = await checkIsAdminUser(currentUser.uid);
      setIsAdmin(inRegistry);
    });
    return () => unsub();
  }, []);

  const navigateTo = useCallback((view: AppView) => {
    setActiveView(view);
    const targetHash = view === 'home' ? '' : `#${view}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAdminTab = useCallback(
    (tab: AdminTab) => {
      setAdminInitialTab(tab);
      navigateTo('admin');
    },
    [navigateTo]
  );

  // Sync URL hash for Back/Forward navigation + private Ctrl+Shift+A admin shortcut
  useEffect(() => {
    const onHashChange = () => {
      setActiveView(parseViewFromLocation());
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        navigateTo('admin');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [navigateTo]);

  // Real-time Firestore catalog & settings subscriptions
  useEffect(() => {
    let loadedCategories = false;
    let loadedDishes = false;
    const markReady = () => {
      if (loadedCategories && loadedDishes) {
        setCatalogLoading(false);
      }
    };

    const unsubCategories = subscribeCategories(
      (list) => {
        setCategories(list);
        loadedCategories = true;
        markReady();
      },
      () => {
        loadedCategories = true;
        markReady();
      }
    );

    const unsubDishes = subscribeDishes(
      (list) => {
        setDishes(list);
        loadedDishes = true;
        markReady();
      },
      () => {
        loadedDishes = true;
        markReady();
      }
    );

    const unsubZones = subscribeDeliveryZones((list) => {
      setZones(list);
    });

    const unsubSettings = subscribeRestaurantSettings((data) => {
      setSettings(data);
    });

    const unsubTestimonials = subscribePublishedTestimonials((list) => {
      setTestimonials(list);
    });

    return () => {
      unsubCategories();
      unsubDishes();
      unsubZones();
      unsubSettings();
      unsubTestimonials();
    };
  }, []);

  // Keep cart prices and availability synced live with Firestore dishes
  useEffect(() => {
    if (dishes.length === 0) return;
    const dishMap = new Map(dishes.map((d) => [d.id, d]));
    setCart((prev) =>
      prev
        .map((item) => {
          const latest = dishMap.get(item.dish.id);
          if (!latest || !latest.isAvailable) return null;
          return { dish: latest, quantity: item.quantity };
        })
        .filter((item): item is CartItem => item !== null)
    );
  }, [dishes]);

  const handleAddToCart = useCallback((dish: Dish) => {
    if (!dish.isAvailable) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.dish.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dish.id === dish.id
            ? { ...item, quantity: Math.min(50, item.quantity + 1) }
            : item
        );
      }
      return [...prev, { dish, quantity: 1 }];
    });
  }, []);

  const handleUpdateQuantity = useCallback((dishId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.dish.id === dishId
            ? { ...item, quantity: Math.min(50, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((dishId: string) => {
    setCart((prev) => prev.filter((item) => item.dish.id !== dishId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleOrderNow = useCallback(() => {
    if (cart.length > 0) {
      setCartOpen(true);
    } else {
      navigateTo('menu');
    }
  }, [cart.length, navigateTo]);

  const handleTrackPlacedOrder = useCallback(
    (orderNumber: string, phone: string) => {
      setTrackingPrefill({ orderNumber, phone });
      navigateTo('track');
    },
    [navigateTo]
  );

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F1E9] text-[#241614]">
      <SplashScreen />
      <Navbar
        activeView={activeView}
        onNavigate={navigateTo}
        cartCount={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        isAdmin={isAdmin}
      />
      <OfflineNotice />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            dishes={dishes}
            zones={zones}
            settings={settings}
            testimonials={testimonials}
            loading={catalogLoading}
            isAdmin={isAdmin}
            onNavigate={navigateTo}
            onOpenAdminTab={openAdminTab}
            onAddToCart={(dish) => {
              handleAddToCart(dish);
              setCartOpen(true);
            }}
            onOrderNow={handleOrderNow}
          />
        )}

        {activeView === 'menu' && (
          <MenuView
            categories={categories}
            dishes={dishes}
            loading={catalogLoading}
            isAdmin={isAdmin}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onOpenCart={() => setCartOpen(true)}
            onOpenAdminTab={openAdminTab}
          />
        )}

        {activeView === 'track' && (
          <TrackOrderView
            initialOrderNumber={trackingPrefill.orderNumber}
            initialPhone={trackingPrefill.phone}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboard
            categories={categories}
            dishes={dishes}
            zones={zones}
            settings={settings}
            initialTab={adminInitialTab}
          />
        )}
      </main>

      <Footer settings={settings} onNavigate={navigateTo} isAdmin={isAdmin} />

      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        zones={zones}
        settings={settings}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onTrackPlacedOrder={handleTrackPlacedOrder}
        onBrowseMenu={() => navigateTo('menu')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RestaurantRayanApp />
    </ErrorBoundary>
  );
}
