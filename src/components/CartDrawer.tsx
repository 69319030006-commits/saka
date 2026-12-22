import { Minus, Plus, Trash2, X, ShoppingBag } from 'lucide-react';
import { useEffect } from 'react';
import { BLUEPRINT_LIMITS, formatTHB, type CartItem } from '../types/store';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (itemId: string, newQty: number) => void;
  onRemove: (itemId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee =
    subtotal === 0 || subtotal >= BLUEPRINT_LIMITS.FREE_SHIPPING_THRESHOLD
      ? 0
      : BLUEPRINT_LIMITS.STANDARD_SHIPPING_FEE;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, BLUEPRINT_LIMITS.FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="ตะกร้าสินค้า"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E2E2DC]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 h-16 border-b border-[#E2E2DC] flex items-center justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-[#111315]">
            ตะกร้าสินค้า ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดตะกร้าสินค้า"
            className="w-10 h-10 flex items-center justify-center text-[#5C6166] hover:text-[#111315] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F7F7F5] border-b border-[#E2E2DC]">
            <p className="text-xs text-[#111315] tabular-nums">
              {remainingForFree === 0
                ? 'คุณได้รับสิทธิ์จัดส่งฟรีทั่วประเทศแล้ว'
                : `สั่งเพิ่มอีก ${formatTHB(remainingForFree)} เพื่อรับสิทธิ์จัดส่งฟรี`}
            </p>
            <div className="mt-2 h-1 w-full bg-[#E2E2DC] overflow-hidden">
              <div
                className="h-full bg-[#111315] transition-transform duration-200 origin-left"
                style={{
                  transform: `scaleX(${Math.min(
                    1,
                    subtotal / BLUEPRINT_LIMITS.FREE_SHIPPING_THRESHOLD
                  )})`,
                }}
              />
            </div>
          </div>
        )}

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#ECECE8]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-3 text-[#5C6166]">
              <ShoppingBag className="w-10 h-10 opacity-40" strokeWidth={1.5} />
              <p className="text-sm font-medium text-[#111315]">ตะกร้าสินค้ายังว่างอยู่</p>
              <p className="text-xs max-w-xs">
                เลือกชมเสื้อผ้ากีฬา SAKA Athletics และเพิ่มสินค้าที่ต้องการลงตะกร้า
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2.5 border border-[#111315] text-sm font-medium text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
              >
                เลือกซื้อสินค้าต่อ
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="py-4 flex gap-4">
                <div className="w-20 h-20 bg-[#ECECE8] shrink-0 overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#111315] truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#5C6166] mt-0.5">
                        ไซส์ {item.size} · {item.color}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`ลบ ${item.name}`}
                      className="p-1 text-[#5C6166] hover:text-[#C8321E] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E2E2DC]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                        aria-label="ลดจำนวน"
                        className="w-8 h-8 flex items-center justify-center text-[#111315] hover:bg-[#ECECE8] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(
                            item.id,
                            Math.min(BLUEPRINT_LIMITS.QTY_MAX, item.quantity + 1)
                          )
                        }
                        aria-label="เพิ่มจำนวน"
                        className="w-8 h-8 flex items-center justify-center text-[#111315] hover:bg-[#ECECE8] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold tabular-nums text-[#111315]">
                      {formatTHB(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer totals */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E2E2DC] bg-[#F7F7F5] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C6166]">
                <span>ยอดรวมสินค้า</span>
                <span className="tabular-nums text-[#111315]">{formatTHB(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C6166]">
                <span>ค่าจัดส่ง</span>
                <span className="tabular-nums text-[#111315]">
                  {shippingFee === 0 ? 'ฟรี' : formatTHB(shippingFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E2E2DC] flex justify-between font-semibold text-base text-[#111315]">
                <span>ยอดชำระสุทธิ</span>
                <span className="tabular-nums">{formatTHB(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-12 bg-[#111315] text-white text-sm font-semibold hover:bg-[#2A2D31] transition-colors cursor-pointer"
            >
              ดำเนินการชำระเงิน
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
