import { Plus, Trash2, UploadCloud } from 'lucide-react';
import React, { useState } from 'react';
import {
  CATEGORY_LABELS,
  formatTHB,
  ORDER_STATUS_LABELS,
  PAYMENT_LABELS,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
} from '../types/store';
import type { ProductFormInput } from '../services/storeService';
import { HERO_IMAGE_URL } from '../data/catalog';

interface AdminViewProps {
  products: Product[];
  usingFallbackCatalog: boolean;
  orders: Order[];
  loadingOrders: boolean;
  onSeedCatalog: () => Promise<void>;
  onSaveProduct: (input: ProductFormInput, isExisting: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'เสื้อวิ่ง (Charcoal)', url: '/src/assets/images/product_running_tee_1797957304450.jpg' },
  { label: 'กางเกงเทรนนิ่ง (Black)', url: '/src/assets/images/product_training_shorts_1797957306398.jpg' },
  { label: 'แจ็กเก็ตวิ่ง (Slate)', url: '/src/assets/images/product_track_jacket_1797957304894.jpg' },
  { label: 'ชุดรัดกล้ามเนื้อ (Graphite)', url: '/src/assets/images/product_compression_tights_1797957305026.jpg' },
  { label: 'เสื้อฮู้ด (Bone White)', url: '/src/assets/images/product_athletic_hoodie_1797957305304.jpg' },
  { label: 'Track Kit Hero', url: HERO_IMAGE_URL },
];

export function AdminView({
  products,
  usingFallbackCatalog,
  orders,
  loadingOrders,
  onSeedCatalog,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
}: AdminViewProps) {
  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState<ProductFormInput>({
    name: '',
    category: 'running',
    price: 990,
    description: '',
    fabric: '100% Recycled Polyester',
    color: 'Black',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 20,
    imageUrl: IMAGE_PRESETS[0].url,
    tag: '',
  });

  const handleSeed = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await onSeedCatalog();
      setMessage('นำเข้าสินค้าทั้ง 6 รายการเข้าสู่ Firebase Firestore เรียบร้อยแล้ว');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'ไม่สามารถนำเข้าสินค้าได้');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await onSaveProduct(form, false);
      setShowAddForm(false);
      setForm({
        name: '',
        category: 'running',
        price: 990,
        description: '',
        fabric: '100% Recycled Polyester',
        color: 'Black',
        sizes: ['S', 'M', 'L', 'XL'],
        stock: 20,
        imageUrl: IMAGE_PRESETS[0].url,
        tag: '',
      });
      setMessage('เพิ่มสินค้าใหม่เรียบร้อยแล้ว');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'ไม่สามารถเพิ่มสินค้าได้');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E2DC] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111315]">
            จัดการร้านค้า SAKA
          </h1>
          <p className="text-sm text-[#5C6166]">
            ดูแลรายการสินค้าและสถานะคำสั่งซื้อบน Firebase Firestore (saka-53028)
          </p>
        </div>

        <div className="inline-flex bg-[#ECECE8] p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'products' ? 'bg-white text-[#111315]' : 'text-[#5C6166] hover:text-[#111315]'
            }`}
          >
            สินค้า ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'orders' ? 'bg-white text-[#111315]' : 'text-[#5C6166] hover:text-[#111315]'
            }`}
          >
            คำสั่งซื้อทั้งหมด ({orders.length})
          </button>
        </div>
      </div>

      {message && (
        <div className="p-4 bg-white border border-[#E2E2DC] text-sm text-[#111315]">
          {message}
        </div>
      )}

      {tab === 'products' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            {usingFallbackCatalog && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSeed}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8321E] text-white text-sm font-medium hover:bg-[#A92817] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <UploadCloud className="w-4 h-4" />
                <span>ซิงก์สินค้าตัวอย่าง 6 ชิ้นเข้าสู่ Firestore</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111315] text-white text-sm font-medium hover:bg-[#2A2D31] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มสินค้าใหม่</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateProduct}
              className="bg-white border border-[#E2E2DC] p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-[#111315]">เพิ่มสินค้าใหม่ลง Firestore</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="ชื่อสินค้า"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-10 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315]"
                />
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ProductCategory })
                  }
                  className="h-10 px-3 border border-[#E2E2DC] text-sm bg-white focus:outline-none focus:border-[#111315]"
                >
                  {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  min={0}
                  placeholder="ราคา (บาท)"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="h-10 px-3 border border-[#E2E2DC] text-sm tabular-nums focus:outline-none focus:border-[#111315]"
                />
                <input
                  required
                  placeholder="สีสินค้า"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="h-10 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315]"
                />
                <input
                  required
                  type="number"
                  min={0}
                  placeholder="จำนวนสต็อก"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                  className="h-10 px-3 border border-[#E2E2DC] text-sm tabular-nums focus:outline-none focus:border-[#111315]"
                />
                <select
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="h-10 px-3 border border-[#E2E2DC] text-sm bg-white focus:outline-none focus:border-[#111315]"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      รูป: {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder="วัสดุผ้า (เช่น 100% Recycled Polyester)"
                value={form.fabric}
                onChange={(e) => setForm({ ...form, fabric: e.target.value })}
                className="w-full h-10 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315]"
              />
              <textarea
                required
                rows={2}
                placeholder="รายละเอียดสินค้า"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full p-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315]"
              />
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 bg-[#111315] text-white text-sm font-medium cursor-pointer"
                >
                  {busy ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-5 py-2.5 border border-[#E2E2DC] text-sm font-medium text-[#111315] cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E2E2DC] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F7F7F5] border-b border-[#E2E2DC] text-xs text-[#5C6166]">
                <tr>
                  <th className="py-3 px-4 font-medium">สินค้า</th>
                  <th className="py-3 px-4 font-medium">หมวดหมู่</th>
                  <th className="py-3 px-4 font-medium text-right">ราคา</th>
                  <th className="py-3 px-4 font-medium text-right">คงเหลือ</th>
                  <th className="py-3 px-4 font-medium text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE8]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-medium text-[#111315]">{p.name}</td>
                    <td className="py-3 px-4 text-[#5C6166]">{CATEGORY_LABELS[p.category]}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatTHB(p.price)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{p.stock}</td>
                    <td className="py-3 px-4 text-right">
                      {!usingFallbackCatalog ? (
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(p.id)}
                          aria-label={`ลบ ${p.name}`}
                          className="p-1.5 text-[#5C6166] hover:text-[#C8321E] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-[#5C6166]">รอซิงก์</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E2DC] overflow-x-auto">
          {loadingOrders ? (
            <div className="p-10 text-center text-sm text-[#5C6166]">กำลังโหลดคำสั่งซื้อ...</div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5C6166]">ยังไม่มีคำสั่งซื้อจากลูกค้า</div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F7F7F5] border-b border-[#E2E2DC] text-xs text-[#5C6166]">
                <tr>
                  <th className="py-3 px-4 font-medium">เลขที่</th>
                  <th className="py-3 px-4 font-medium">ลูกค้า</th>
                  <th className="py-3 px-4 font-medium">ชำระเงิน</th>
                  <th className="py-3 px-4 font-medium text-right">ยอดสุทธิ</th>
                  <th className="py-3 px-4 font-medium">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE8]">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 px-4 font-medium tabular-nums text-[#111315]">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#111315]">{order.customerName}</p>
                      <p className="text-xs text-[#5C6166]">{order.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-[#5C6166]">
                      {PAYMENT_LABELS[order.paymentMethod]}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatTHB(order.total)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="h-9 px-2.5 border border-[#E2E2DC] bg-white text-xs focus:outline-none focus:border-[#111315]"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
