import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  buildCartItemId,
  type CartItem,
  type Order,
  type OrderItemSnapshot,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductCategory,
  sanitizeIdSegment,
  type UserProfile,
} from '../types/store';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

// Public product catalog
export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedCatalogProducts(products: Product[]): Promise<number> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    const bounded = products.slice(0, 10);
    for (const p of bounded) {
      const ref = doc(db, path, sanitizeIdSegment(p.id));
      const payload: Record<string, unknown> = {
        name: clip(p.name, BLUEPRINT_LIMITS.NAME_MAX),
        category: p.category,
        price: Math.max(0, Number(p.price)),
        description: clip(p.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
        fabric: clip(p.fabric, BLUEPRINT_LIMITS.FABRIC_MAX),
        color: clip(p.color, BLUEPRINT_LIMITS.COLOR_MAX),
        sizes: p.sizes.slice(0, 10).map((s) => clip(s, BLUEPRINT_LIMITS.SIZE_MAX)),
        stock: Math.max(0, Math.round(Number(p.stock))),
        imageUrl: clip(p.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (p.tag) {
        payload.tag = clip(p.tag, BLUEPRINT_LIMITS.TAG_MAX);
      }
      batch.set(ref, payload);
    }
    await batch.commit();
    return bounded.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ProductFormInput {
  id?: string;
  name: string;
  category: ProductCategory;
  price: number;
  description: string;
  fabric: string;
  color: string;
  sizes: string[];
  stock: number;
  imageUrl: string;
  tag?: string;
}

export async function saveProduct(input: ProductFormInput, isExisting: boolean): Promise<string> {
  const productId = input.id
    ? sanitizeIdSegment(input.id)
    : `saka-${Date.now().toString(36)}`;
  const path = `products/${productId}`;
  try {
    const ref = doc(db, 'products', productId);
    const cleanedTag = input.tag ? clip(input.tag, BLUEPRINT_LIMITS.TAG_MAX) : '';
    const baseData: Record<string, unknown> = {
      name: clip(input.name, BLUEPRINT_LIMITS.NAME_MAX),
      category: input.category,
      price: Math.max(0, Math.min(1000000, Number(input.price))),
      description: clip(input.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
      fabric: clip(input.fabric, BLUEPRINT_LIMITS.FABRIC_MAX),
      color: clip(input.color, BLUEPRINT_LIMITS.COLOR_MAX),
      sizes:
        input.sizes.length > 0
          ? input.sizes.slice(0, 10).map((s) => clip(s, BLUEPRINT_LIMITS.SIZE_MAX))
          : ['M'],
      stock: Math.max(0, Math.min(100000, Math.round(Number(input.stock)))),
      imageUrl: clip(input.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      updatedAt: serverTimestamp(),
    };
    if (cleanedTag) {
      baseData.tag = cleanedTag;
    }

    if (isExisting) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return productId;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const cleanId = sanitizeIdSegment(productId);
  const path = `products/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'products', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Private user profile (PII isolated)
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      email: String(data.email ?? ''),
      displayName: String(data.displayName ?? ''),
      phone: String(data.phone ?? ''),
      address: String(data.address ?? ''),
      province: String(data.province ?? ''),
      postalCode: String(data.postalCode ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}/private/info`;
  try {
    const ref = doc(db, 'users', profile.uid, 'private', 'info');
    const existing = await getDoc(ref);
    const mutableFields = {
      displayName: clip(profile.displayName, BLUEPRINT_LIMITS.NAME_MAX),
      phone: clip(profile.phone, BLUEPRINT_LIMITS.PHONE_MAX),
      address: clip(profile.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
      province: clip(profile.province, BLUEPRINT_LIMITS.PROVINCE_MAX),
      postalCode: clip(profile.postalCode, BLUEPRINT_LIMITS.POSTAL_MAX),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        uid: profile.uid,
        email: clip(profile.email, BLUEPRINT_LIMITS.EMAIL_MAX),
        ...mutableFields,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Shopping cart subcollection
export async function fetchUserCart(uid: string): Promise<CartItem[]> {
  const path = `users/${uid}/cart`;
  try {
    const q = query(collection(db, 'users', uid, 'cart'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId),
        name: String(data.name),
        category: data.category as ProductCategory,
        price: Number(data.price),
        size: String(data.size),
        color: String(data.color),
        imageUrl: String(data.imageUrl),
        quantity: Number(data.quantity),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCartItem(uid: string, item: CartItem): Promise<void> {
  const itemId = buildCartItemId(item.productId, item.size);
  const path = `users/${uid}/cart/${itemId}`;
  try {
    const ref = doc(db, 'users', uid, 'cart', itemId);
    const existing = await getDoc(ref);
    const qty = Math.max(1, Math.min(BLUEPRINT_LIMITS.QTY_MAX, Math.round(item.quantity)));
    if (existing.exists()) {
      await updateDoc(ref, {
        name: clip(item.name, BLUEPRINT_LIMITS.NAME_MAX),
        category: item.category,
        price: Math.max(0, Number(item.price)),
        color: clip(item.color, BLUEPRINT_LIMITS.COLOR_MAX),
        imageUrl: clip(item.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
        quantity: qty,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        productId: sanitizeIdSegment(item.productId),
        name: clip(item.name, BLUEPRINT_LIMITS.NAME_MAX),
        category: item.category,
        price: Math.max(0, Number(item.price)),
        size: clip(item.size, BLUEPRINT_LIMITS.SIZE_MAX),
        color: clip(item.color, BLUEPRINT_LIMITS.COLOR_MAX),
        imageUrl: clip(item.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
        quantity: qty,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCartItem(uid: string, itemId: string): Promise<void> {
  const cleanId = sanitizeIdSegment(itemId);
  const path = `users/${uid}/cart/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUserCart(uid: string, itemIds: string[]): Promise<void> {
  if (itemIds.length === 0) return;
  const path = `users/${uid}/cart`;
  try {
    const batch = writeBatch(db);
    for (const id of itemIds.slice(0, 50)) {
      batch.delete(doc(db, 'users', uid, 'cart', sanitizeIdSegment(id)));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Orders
export interface CreateOrderInput {
  userId: string;
  customerEmail: string;
  customerName: string;
  phone: string;
  shippingAddress: string;
  province: string;
  postalCode: string;
  note: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  const orderId = `ord-${Date.now().toString(36)}-${randPart.toLowerCase()}`;
  const orderNumber = `SK-${datePart}-${randPart}`;
  const path = `orders/${orderId}`;

  const itemSnapshots: OrderItemSnapshot[] = input.items.slice(0, 20).map((item) => ({
    productId: sanitizeIdSegment(item.productId),
    name: clip(item.name, BLUEPRINT_LIMITS.NAME_MAX),
    price: Math.max(0, Number(item.price)),
    size: clip(item.size, BLUEPRINT_LIMITS.SIZE_MAX),
    color: clip(item.color, BLUEPRINT_LIMITS.COLOR_MAX),
    quantity: Math.max(1, Math.min(BLUEPRINT_LIMITS.QTY_MAX, Math.round(item.quantity))),
    imageUrl: clip(item.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
  }));

  const subtotal = itemSnapshots.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee =
    subtotal >= BLUEPRINT_LIMITS.FREE_SHIPPING_THRESHOLD
      ? 0
      : BLUEPRINT_LIMITS.STANDARD_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  try {
    const payload = {
      orderNumber,
      userId: input.userId,
      customerEmail: clip(input.customerEmail, BLUEPRINT_LIMITS.EMAIL_MAX),
      customerName: clip(input.customerName, BLUEPRINT_LIMITS.NAME_MAX),
      phone: clip(input.phone, BLUEPRINT_LIMITS.PHONE_MAX),
      shippingAddress: clip(input.shippingAddress, BLUEPRINT_LIMITS.ADDRESS_MAX),
      province: clip(input.province, BLUEPRINT_LIMITS.PROVINCE_MAX),
      postalCode: clip(input.postalCode, BLUEPRINT_LIMITS.POSTAL_MAX),
      note: clip(input.note, BLUEPRINT_LIMITS.NOTE_MAX),
      paymentMethod: input.paymentMethod,
      items: itemSnapshots,
      subtotal,
      shippingFee,
      total,
      status: 'pending' as OrderStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'orders', orderId), payload);

    return {
      id: orderId,
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
  } catch (error) {
    // Fallback without orderBy in case composite index isn't created yet
    try {
      const qFallback = query(collection(db, path), where('userId', '==', uid), limit(50));
      const snap = await getDocs(qFallback);
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }));
      return rows.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function fetchAllOrdersForAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
    return rows.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const cleanId = sanitizeIdSegment(orderId);
  const path = `orders/${cleanId}`;
  try {
    await updateDoc(doc(db, 'orders', cleanId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
