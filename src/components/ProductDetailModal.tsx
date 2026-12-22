import { Minus, Plus, X, Check } from 'lucide-react';
import { useState, useEffect } from 'react';
import { CATEGORY_LABELS, formatTHB, type Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, quantity: number) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] ?? 'M');
      setQuantity(1);
      setAdded(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    if (outOfStock) return;
    onAddToCart(product, selectedSize || product.sizes[0] || 'M', quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white border border-[#E2E2DC] max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 text-[#111315] flex items-center justify-center hover:bg-[#ECECE8] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Image */}
        <div className="bg-[#ECECE8] aspect-[4/3] md:aspect-auto md:h-full overflow-hidden">
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#5C6166]">
              <span>{CATEGORY_LABELS[product.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{product.color}</span>
              {product.tag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C8321E] font-medium">{product.tag}</span>
                </>
              )}
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#111315] leading-tight">
                {product.name}
              </h2>
              <p className="text-xl font-semibold tabular-nums text-[#111315]">
                {formatTHB(product.price)}
              </p>
            </div>

            <p className="text-sm text-[#5C6166] leading-relaxed">{product.description}</p>

            <div className="pt-3 border-t border-[#ECECE8] space-y-1 text-xs text-[#5C6166]">
              <div className="flex justify-between gap-4">
                <span>วัสดุ</span>
                <span className="text-[#111315] text-right">{product.fabric}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>คงเหลือ</span>
                <span className={`tabular-nums ${outOfStock ? 'text-[#C8321E]' : 'text-[#111315]'}`}>
                  {outOfStock ? 'สินค้าหมด' : `${product.stock} ชิ้น`}
                </span>
              </div>
            </div>

            {/* Size Selector */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#111315]">เลือกไซส์</span>
                <span className="text-[#5C6166]">ขนาดมาตรฐานเอเชีย</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[48px] h-10 px-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                        active
                          ? 'bg-[#111315] text-white border-[#111315]'
                          : 'bg-white text-[#111315] border-[#E2E2DC] hover:border-[#111315]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Stepper */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#111315]">จำนวน</span>
              <div className="inline-flex items-center border border-[#E2E2DC]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="ลดจำนวน"
                  className="w-10 h-10 flex items-center justify-center text-[#111315] hover:bg-[#ECECE8] transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="เพิ่มจำนวน"
                  className="w-10 h-10 flex items-center justify-center text-[#111315] hover:bg-[#ECECE8] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ECECE8] space-y-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="w-full h-12 bg-[#111315] text-white text-sm font-semibold hover:bg-[#2A2D31] disabled:bg-[#9CA3AF] disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>เพิ่มลงตะกร้าแล้ว</span>
                </>
              ) : outOfStock ? (
                <span>สินค้าหมดชั่วคราว</span>
              ) : (
                <span className="tabular-nums">
                  เพิ่มลงตะกร้า — {formatTHB(product.price * quantity)}
                </span>
              )}
            </button>
            <p className="text-xs text-[#5C6166] text-center">
              ส่งฟรีเมื่อสั่งซื้อครบ ฿1,500 · เปลี่ยนไซส์ได้ภายใน 14 วัน
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
