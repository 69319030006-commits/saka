import type { User } from 'firebase/auth';
import { Package, RefreshCw } from 'lucide-react';
import {
  formatTHB,
  ORDER_STATUS_LABELS,
  PAYMENT_LABELS,
  type Order,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface OrdersViewProps {
  user: User | null;
  orders: Order[];
  loading: boolean;
  onRefresh: () => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onSignIn: () => void;
  onGoToStore: () => void;
}

export function OrdersView({
  user,
  orders,
  loading,
  onRefresh,
  onCancelOrder,
  onSignIn,
  onGoToStore,
}: OrdersViewProps) {
  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#E2E2DC] p-10 text-center space-y-4">
          <Package className="w-10 h-10 mx-auto text-[#5C6166] opacity-50" strokeWidth={1.5} />
          <h1 className="font-display text-3xl font-bold text-[#111315]">ประวัติคำสั่งซื้อของคุณ</h1>
          <p className="text-sm text-[#5C6166] max-w-md mx-auto">
            เข้าสู่ระบบด้วยบัญชี Gmail เพื่อดูรายการสั่งซื้อทั้งหมดและตรวจสอบสถานะการจัดส่งของคุณ
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-2 px-6 py-3 bg-[#111315] text-white text-sm font-medium hover:bg-[#2A2D31] transition-colors cursor-pointer"
          >
            เข้าสู่ระบบด้วย Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E2DC] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111315]">
            คำสั่งซื้อของฉัน
          </h1>
          <p className="text-sm text-[#5C6166]">บัญชี {user.email}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#E2E2DC] bg-white text-sm font-medium text-[#111315] hover:border-[#111315] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>รีเฟรช</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#5C6166]">กำลังโหลดข้อมูลคำสั่งซื้อ...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-[#E2E2DC] p-12 text-center space-y-4">
          <p className="text-base font-medium text-[#111315]">ยังไม่มีประวัติคำสั่งซื้อ</p>
          <button
            type="button"
            onClick={onGoToStore}
            className="px-6 py-3 bg-[#111315] text-white text-sm font-medium cursor-pointer"
          >
            เลือกชมสินค้า SAKA
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <article key={order.id} className="bg-white border border-[#E2E2DC] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#ECECE8]">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#111315] tabular-nums">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-[#5C6166]">
                    {PAYMENT_LABELS[order.paymentMethod]}
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span
                      className={
                        order.status === 'cancelled'
                          ? 'text-[#C8321E] font-medium'
                          : 'text-[#111315] font-medium'
                      }
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold tabular-nums text-[#111315]">
                    {formatTHB(order.total)}
                  </span>
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onCancelOrder(order.id)}
                      className="text-xs font-medium text-[#C8321E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      ยกเลิกคำสั่งซื้อ
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#ECECE8]">
                {order.items.map((item, idx) => (
                  <div key={`${order.id}-${item.productId}-${idx}`} className="py-3 flex gap-4 items-center">
                    <div className="w-14 h-14 bg-[#ECECE8] shrink-0 overflow-hidden">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#111315] truncate">{item.name}</p>
                      <p className="text-xs text-[#5C6166]">
                        ไซส์ {item.size} · {item.color} · จำนวน {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-medium tabular-nums text-[#111315] shrink-0">
                      {formatTHB(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#ECECE8] text-xs text-[#5C6166]">
                จัดส่ง: {order.customerName} ({order.phone}) — {order.shippingAddress}, {order.province}{' '}
                {order.postalCode}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
