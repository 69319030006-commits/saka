import type { Timestamp } from 'firebase/firestore';

export type ProductCategory = 'running' | 'training' | 'outerwear' | 'compression';
export type PaymentMethod = 'promptpay' | 'cod' | 'card';
export type OrderStatus = 'pending' | 'paid' | 'shipping' | 'delivered' | 'cancelled';

export interface Product {
  id: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CartItem {
  id: string; // `${productId}_${size}`
  productId: string;
  name: string;
  category: ProductCategory;
  price: number;
  size: string;
  color: string;
  imageUrl: string;
  quantity: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  address: string;
  province: string;
  postalCode: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  phone: string;
  shippingAddress: string;
  province: string;
  postalCode: string;
  note: string;
  paymentMethod: PaymentMethod;
  items: OrderItemSnapshot[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  NAME_MAX: 120,
  DESCRIPTION_MAX: 800,
  FABRIC_MAX: 120,
  COLOR_MAX: 60,
  IMAGE_URL_MAX: 500,
  TAG_MAX: 40,
  EMAIL_MAX: 160,
  PHONE_MIN: 8,
  PHONE_MAX: 30,
  ADDRESS_MIN: 5,
  ADDRESS_MAX: 400,
  PROVINCE_MAX: 80,
  POSTAL_MIN: 4,
  POSTAL_MAX: 10,
  NOTE_MAX: 300,
  SIZE_MAX: 20,
  QTY_MAX: 50,
  FREE_SHIPPING_THRESHOLD: 1500,
  STANDARD_SHIPPING_FEE: 60,
} as const;

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  running: 'วิ่ง',
  training: 'เทรนนิ่ง',
  outerwear: 'เสื้อแจ็กเก็ต',
  compression: 'รัดกล้ามเนื้อ',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  promptpay: 'พร้อมเพย์ (QR Code)',
  cod: 'เก็บเงินปลายทาง (COD)',
  card: 'บัตรเครดิต / เดบิต',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'รอชำระเงิน / รอยืนยัน',
  paid: 'ชำระเงินแล้ว',
  shipping: 'กำลังจัดส่ง',
  delivered: 'จัดส่งสำเร็จ',
  cancelled: 'ยกเลิกแล้ว',
};

export function sanitizeIdSegment(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'item';
}

export function buildCartItemId(productId: string, size: string): string {
  return `${sanitizeIdSegment(productId)}_${sanitizeIdSegment(size)}`;
}

export function formatTHB(amount: number): string {
  return `฿${Math.round(amount).toLocaleString('th-TH')}`;
}
