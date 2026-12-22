import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ArrowRight, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type AppView } from './components/Header';
import { OrdersView } from './components/OrdersView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SafeImage } from './components/SafeImage';
import { HERO_IMAGE_URL, INITIAL_CATALOG } from './data/catalog';
import { ADMIN_EMAIL, auth, googleProvider } from './lib/firebase';
import {
  clearUserCart,
  createOrder,
  deleteProduct,
  fetchAllOrdersForAdmin,
  fetchProducts,
  fetchUserCart,
  fetchUserOrders,
  fetchUserProfile,
  removeCartItem,
  saveProduct,
  saveUserProfile,
  seedCatalogProducts,
  updateOrderStatus,
  upsertCartItem,
  type ProductFormInput,
} from './services/storeService';
import {
  buildCartItemId,
  CATEGORY_LABELS,
  formatTHB,
  type CartItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductCategory,
  type UserProfile,
} from './types/store';

const GUEST_CART_KEY = 'saka_guest_cart_v1';

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}

function SAKAStore() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [view, setView] = useState<AppView>('store');
  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const [products, setProducts] = useState<Product[]>(INITIAL_CATALOG);
  const [usingFallbackCatalog, setUsingFallbackCatalog] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => readGuestCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [loadingAdminOrders, setLoadingAdminOrders] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email === ADMIN_EMAIL
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Load public catalog from Firestore
  const loadCatalog = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const docs = await fetchProducts();
      if (docs.length > 0) {
        setProducts(docs);
        setUsingFallbackCatalog(false);
      } else {
        setProducts(INITIAL_CATALOG);
        setUsingFallbackCatalog(true);
      }
    } catch {
      setProducts(INITIAL_CATALOG);
      setUsingFallbackCatalog(true);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Auth readiness gate & cart/profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setOrders([]);
        setAdminOrders([]);
        setCart(readGuestCart());
        return;
      }

      if (!nextUser.emailVerified) {
        showToast('กรุณายืนยันอีเมล Google ก่อนใช้งานการบันทึกข้อมูล');
        return;
      }

      try {
        const [loadedProfile, remoteCart] = await Promise.all([
          fetchUserProfile(nextUser.uid),
          fetchUserCart(nextUser.uid),
        ]);
        setProfile(loadedProfile);

        // Merge any guest cart items into Firestore cart
        const guestItems = readGuestCart();
        if (guestItems.length > 0) {
          const mergedMap = new Map<string, CartItem>();
          for (const item of remoteCart) mergedMap.set(item.id, item);
          for (const g of guestItems) {
            const id = buildCartItemId(g.productId, g.size);
            const existing = mergedMap.get(id);
            const mergedItem: CartItem = existing
              ? { ...existing, quantity: Math.min(50, existing.quantity + g.quantity) }
              : { ...g, id };
            mergedMap.set(id, mergedItem);
            await upsertCartItem(nextUser.uid, mergedItem);
          }
          localStorage.removeItem(GUEST_CART_KEY);
          setCart(Array.from(mergedMap.values()));
        } else {
          setCart(remoteCart);
        }
      } catch {
        // Error already logged by handleFirestoreError
      }
    });
    return unsub;
  }, [showToast]);

  const loadOrders = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setLoadingOrders(true);
    try {
      const list = await fetchUserOrders(user.uid);
      setOrders(list);
    } catch {
      showToast('ไม่สามารถโหลดประวัติคำสั่งซื้อได้');
    } finally {
      setLoadingOrders(false);
    }
  }, [user, showToast]);

  const loadAdminOrders = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminOrders(true);
    try {
      const list = await fetchAllOrdersForAdmin();
      setAdminOrders(list);
    } catch {
      showToast('ไม่สามารถโหลดคำสั่งซื้อทั้งหมดได้');
    } finally {
      setLoadingAdminOrders(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (view === 'orders' && authReady && user) {
      void loadOrders();
    }
    if (view === 'admin' && authReady && isAdmin) {
      void loadAdminOrders();
    }
  }, [view, authReady, user, isAdmin, loadOrders, loadAdminOrders]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('เข้าสู่ระบบด้วย Google เรียบร้อยแล้ว');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('ไม่สามารถเข้าสู่ระบบได้ กรุณาลองอีกครั้ง');
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setView('store');
      showToast('ออกจากระบบแล้ว');
    } catch {
      showToast('ไม่สามารถออกจากระบบได้');
    }
  };

  const handleNavigate = (nextView: AppView, category?: string) => {
    setView(nextView);
    if (nextView === 'store' && category) {
      setActiveCategory(category as 'all' | ProductCategory);
      setTimeout(() => {
        if (category === 'all') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = async (product: Product, size: string, quantity = 1) => {
    const id = buildCartItemId(product.id, size);
    const existing = cart.find((item) => item.id === id);
    const nextQty = Math.min(50, (existing?.quantity ?? 0) + quantity);
    const nextItem: CartItem = {
      id,
      productId: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      size,
      color: product.color,
      imageUrl: product.imageUrl,
      quantity: nextQty,
    };

    const nextCart = existing
      ? cart.map((item) => (item.id === id ? nextItem : item))
      : [...cart, nextItem];
    setCart(nextCart);
    showToast(`เพิ่ม ${product.name} (ไซส์ ${size}) ลงตะกร้าแล้ว`);

    if (user && user.emailVerified) {
      try {
        await upsertCartItem(user.uid, nextItem);
      } catch {
        showToast('บันทึกตะกร้าไปยัง Firebase ไม่สำเร็จ');
      }
    } else {
      writeGuestCart(nextCart);
    }
  };

  const handleUpdateQty = async (itemId: string, newQty: number) => {
    if (newQty <= 0) {
      await handleRemoveCartItem(itemId);
      return;
    }
    const target = cart.find((i) => i.id === itemId);
    if (!target) return;
    const updated: CartItem = { ...target, quantity: Math.min(50, newQty) };
    const nextCart = cart.map((i) => (i.id === itemId ? updated : i));
    setCart(nextCart);

    if (user && user.emailVerified) {
      try {
        await upsertCartItem(user.uid, updated);
      } catch {
        showToast('อัปเดตจำนวนสินค้าไม่สำเร็จ');
      }
    } else {
      writeGuestCart(nextCart);
    }
  };

  const handleRemoveCartItem = async (itemId: string) => {
    const nextCart = cart.filter((i) => i.id !== itemId);
    setCart(nextCart);
    if (user && user.emailVerified) {
      try {
        await removeCartItem(user.uid, itemId);
      } catch {
        showToast('ลบสินค้าไม่สำเร็จ');
      }
    } else {
      writeGuestCart(nextCart);
    }
  };

  const handleSubmitOrder = async (payload: {
    customerName: string;
    phone: string;
    shippingAddress: string;
    province: string;
    postalCode: string;
    note: string;
    paymentMethod: PaymentMethod;
  }): Promise<Order> => {
    if (!user || !user.emailVerified || !user.email) {
      throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Gmail ที่ยืนยันแล้วก่อนสั่งซื้อ');
    }

    const order = await createOrder({
      userId: user.uid,
      customerEmail: user.email,
      ...payload,
      items: cart,
    });

    const nextProfile: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: payload.customerName,
      phone: payload.phone,
      address: payload.shippingAddress,
      province: payload.province,
      postalCode: payload.postalCode,
    };

    const itemIds = cart.map((i) => i.id);
    await Promise.all([
      saveUserProfile(nextProfile),
      clearUserCart(user.uid, itemIds),
    ]);

    setProfile(nextProfile);
    setCart([]);
    localStorage.removeItem(GUEST_CART_KEY);
    setOrders((prev) => [order, ...prev]);
    return order;
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await updateOrderStatus(orderId, 'cancelled');
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
      showToast('ยกเลิกคำสั่งซื้อเรียบร้อยแล้ว');
    } catch {
      showToast('ไม่สามารถยกเลิกคำสั่งซื้อนี้ได้');
    }
  };

  const handleAdminSeed = async () => {
    await seedCatalogProducts(INITIAL_CATALOG);
    await loadCatalog();
    showToast('ซิงก์สินค้าไปยัง Firebase Firestore เรียบร้อยแล้ว');
  };

  const handleAdminSaveProduct = async (input: ProductFormInput, isExisting: boolean) => {
    await saveProduct(input, isExisting);
    await loadCatalog();
  };

  const handleAdminDeleteProduct = async (productId: string) => {
    await deleteProduct(productId);
    await loadCatalog();
    showToast('ลบสินค้าเรียบร้อยแล้ว');
  };

  const handleAdminUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await updateOrderStatus(orderId, status);
    setAdminOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    showToast('อัปเดตสถานะคำสั่งซื้อเรียบร้อยแล้ว');
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      const catOk = activeCategory === 'all' || p.category === activeCategory;
      const queryOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        CATEGORY_LABELS[p.category].toLowerCase().includes(q);
      return catOk && queryOk;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, activeCategory, searchTerm, sortBy]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#111315]">
      <Header
        currentView={view}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        isAdmin={isAdmin}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {view === 'store' && (
          <>
            {/* Section 1: Split Editorial Hero */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-10 lg:pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-6 gap-8">
                  <div className="space-y-5">
                    <p className="text-xs font-medium tracking-[0.08em] text-[#5C6166]">
                      SAKA Performance Collection · 2026
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#111315] leading-[1.08] [text-wrap:balance]">
                      ออกแบบเพื่อทุกก้าว
                      <br />
                      ของการวิ่งและการซ้อม
                    </h1>
                    <p className="text-base text-[#5C6166] leading-relaxed max-w-md">
                      เสื้อผ้ากีฬาเนื้อผ้าเทคนิคน้ำหนักเบา ระบายเหงื่อรวดเร็ว ตัดเย็บเรียบง่ายสำหรับนักวิ่งและสายเทรนนิ่งในอากาศเมืองไทย
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        catalogRef.current?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#111315] text-white text-sm font-semibold hover:bg-[#2A2D31] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>เลือกซื้อคอลเลกชัน</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {!user && (
                      <button
                        type="button"
                        onClick={handleSignIn}
                        className="text-sm font-medium text-[#111315] underline underline-offset-4 hover:text-[#C8321E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        เข้าสู่ระบบด้วย Gmail
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7 bg-[#ECECE8] aspect-[16/10] lg:aspect-auto lg:min-h-[460px] overflow-hidden">
                  <SafeImage
                    src={HERO_IMAGE_URL}
                    alt="นักวิ่งสวมใส่ชุดกีฬา SAKA Athletics บนลู่วิ่งคอนกรีตยามเช้า"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Featured Collection Grid */}
            <section
              ref={catalogRef}
              id="catalog"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-t border-[#E2E2DC]"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div className="space-y-1">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111315]">
                    คอลเลกชันเสื้อผ้ากีฬา
                  </h2>
                  <p className="text-sm text-[#5C6166] tabular-nums">
                    แสดง {filteredProducts.length} รายการ · จัดส่งฟรีเมื่อสั่งซื้อครบ ฿1,500
                  </p>
                </div>

                {/* Search & Sort Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5C6166] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="ค้นหาชื่อรุ่น หรือสี..."
                      aria-label="ค้นหาสินค้า"
                      className="h-10 pl-9 pr-3 w-56 bg-white border border-[#E2E2DC] text-sm text-[#111315] placeholder:text-[#5C6166] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
                    }
                    aria-label="เรียงลำดับสินค้า"
                    className="h-10 px-3 bg-white border border-[#E2E2DC] text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
                  >
                    <option value="featured">แนะนำ</option>
                    <option value="price-asc">ราคา: ต่ำ → สูง</option>
                    <option value="price-desc">ราคา: สูง → ต่ำ</option>
                  </select>
                </div>
              </div>

              {/* Interactive Category Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECECE8] w-fit mb-10">
                {(
                  [
                    ['all', 'ทั้งหมด'],
                    ['running', CATEGORY_LABELS.running],
                    ['training', CATEGORY_LABELS.training],
                    ['outerwear', CATEGORY_LABELS.outerwear],
                    ['compression', CATEGORY_LABELS.compression],
                  ] as const
                ).map(([value, label]) => {
                  const active = activeCategory === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setActiveCategory(value)}
                      className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#111315]'
                          : 'text-[#5C6166] hover:text-[#111315]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {loadingProducts ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="space-y-3 animate-pulse">
                      <div className="aspect-[4/3] bg-[#ECECE8]" />
                      <div className="h-4 w-1/3 bg-[#ECECE8]" />
                      <div className="h-5 w-2/3 bg-[#ECECE8]" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-16 text-center bg-white border border-[#E2E2DC] space-y-3">
                  <p className="text-base font-medium text-[#111315]">
                    ไม่พบสินค้าที่ตรงกับคำค้นหา
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setActiveCategory('all');
                    }}
                    className="text-sm font-medium text-[#111315] underline underline-offset-4 cursor-pointer"
                  >
                    แสดงสินค้าทั้งหมด
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                  {filteredProducts.map((product) => (
                    <article
                      key={product.id}
                      className="group flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="block w-full aspect-[4/3] bg-[#ECECE8] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111315]"
                        >
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <div className="pt-4 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-[#5C6166]">
                            <span>{CATEGORY_LABELS[product.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{product.color}</span>
                            {product.tag && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#C8321E] font-medium">
                                  {product.tag}
                                </span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="text-left block w-full cursor-pointer"
                          >
                            <h3 className="text-base font-semibold text-[#111315] group-hover:underline underline-offset-4">
                              {product.name}
                            </h3>
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 mt-auto flex items-center justify-between border-t border-[#ECECE8]">
                        <span className="text-sm font-semibold tabular-nums text-[#111315]">
                          {formatTHB(product.price)}
                        </span>
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() =>
                            handleAddToCart(product, product.sizes[0] ?? 'M', 1)
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111315] hover:text-[#C8321E] disabled:text-[#9CA3AF] transition-colors cursor-pointer py-1 whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>
                            {product.stock <= 0
                              ? 'สินค้าหมด'
                              : `เพิ่มลงตะกร้า (${product.sizes[0] ?? 'M'})`}
                          </span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Section 3: Craftsmanship & Store Commitments */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 border-t border-[#E2E2DC]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                <div className="lg:col-span-5 space-y-3">
                  <p className="text-xs font-medium text-[#5C6166]">มาตรฐาน SAKA</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111315] [text-wrap:balance]">
                    เน้นเนื้อผ้าและฟังก์ชันการใช้งานจริง
                  </h2>
                </div>
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8 pt-1">
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#111315]">
                      01. ระบายอากาศเร็ว
                    </h3>
                    <p className="text-sm text-[#5C6166] leading-relaxed">
                      เลือกใช้ผ้าตาข่ายไมโครและไนลอนน้ำหนักเบาที่แห้งไว เหมาะกับสภาพอากาศร้อนชื้น
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#111315]">
                      02. จัดส่งทั่วไทย
                    </h3>
                    <p className="text-sm text-[#5C6166] leading-relaxed">
                      จัดส่งฟรีเมื่อยอดสั่งซื้อครบ ฿1,500 รองรับทั้งพร้อมเพย์ เก็บเงินปลายทาง และบัตร
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#111315]">
                      03. เปลี่ยนไซส์ได้ 14 วัน
                    </h3>
                    <p className="text-sm text-[#5C6166] leading-relaxed">
                      สินค้าทุกชิ้นสามารถแจ้งเปลี่ยนขนาดได้ภายใน 14 วันหากยังอยู่ในสภาพสมบูรณ์
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {view === 'checkout' && (
          <CheckoutView
            user={user}
            profile={profile}
            items={cart}
            onBack={() => handleNavigate('store')}
            onSignIn={handleSignIn}
            onSubmitOrder={handleSubmitOrder}
            onGoToOrders={() => handleNavigate('orders')}
          />
        )}

        {view === 'orders' && (
          <OrdersView
            user={user}
            orders={orders}
            loading={loadingOrders}
            onRefresh={loadOrders}
            onCancelOrder={handleCancelOrder}
            onSignIn={handleSignIn}
            onGoToStore={() => handleNavigate('store', 'all')}
          />
        )}

        {view === 'admin' && isAdmin && (
          <AdminView
            products={products}
            usingFallbackCatalog={usingFallbackCatalog}
            orders={adminOrders}
            loadingOrders={loadingAdminOrders}
            onSeedCatalog={handleAdminSeed}
            onSaveProduct={handleAdminSaveProduct}
            onDeleteProduct={handleAdminDeleteProduct}
            onUpdateOrderStatus={handleAdminUpdateOrderStatus}
          />
        )}
      </main>

      {/* Section 4: Quiet Footer */}
      <footer className="border-t border-[#E2E2DC] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="font-display text-xl font-bold tracking-[0.06em] text-[#111315]">
              SAKA
            </span>
            <p className="text-xs text-[#5C6166]">
              © 2026 SAKA Athletics · ร้านเสื้อผ้ากีฬาออนไลน์
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5C6166]">
            <button
              type="button"
              onClick={() => handleNavigate('store', 'all')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              สินค้าทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('orders')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              ติดตามคำสั่งซื้อ
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              ตะกร้าสินค้า
            </button>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onCheckout={() => {
          setCartOpen(false);
          handleNavigate('checkout');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 bg-[#111315] text-white text-sm font-medium whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SAKAStore />
    </ErrorBoundary>
  );
}
