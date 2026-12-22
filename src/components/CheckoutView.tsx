import type { User } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, CreditCard, QrCode, Truck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  formatTHB,
  PAYMENT_LABELS,
  type CartItem,
  type Order,
  type PaymentMethod,
  type UserProfile,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface CheckoutViewProps {
  user: User | null;
  profile: UserProfile | null;
  items: CartItem[];
  onBack: () => void;
  onSignIn: () => void;
  onSubmitOrder: (payload: {
    customerName: string;
    phone: string;
    shippingAddress: string;
    province: string;
    postalCode: string;
    note: string;
    paymentMethod: PaymentMethod;
  }) => Promise<Order>;
  onGoToOrders: () => void;
}

export function CheckoutView({
  user,
  profile,
  items,
  onBack,
  onSignIn,
  onSubmitOrder,
  onGoToOrders,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [province, setProvince] = useState('กรุงเทพมหานคร');
  const [postalCode, setPostalCode] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('promptpay');
  const [cardLast4, setCardLast4] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    setCustomerName(profile?.displayName || user?.displayName || '');
    setPhone(profile?.phone || '');
    setShippingAddress(profile?.address || '');
    setProvince(profile?.province || 'กรุงเทพมหานคร');
    setPostalCode(profile?.postalCode || '');
  }, [profile, user]);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingFee =
    subtotal === 0 || subtotal >= BLUEPRINT_LIMITS.FREE_SHIPPING_THRESHOLD
      ? 0
      : BLUEPRINT_LIMITS.STANDARD_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  if (confirmedOrder) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-[#E2E2DC] p-8 sm:p-10 space-y-8">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-[#111315] shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="space-y-1">
              <p className="text-xs text-[#5C6166]">
                เลขที่คำสั่งซื้อ {confirmedOrder.orderNumber}
              </p>
              <h1 className="font-display text-3xl font-bold text-[#111315]">
                ยืนยันคำสั่งซื้อเรียบร้อยแล้ว
              </h1>
              <p className="text-sm text-[#5C6166]">
                บันทึกข้อมูลลง Firebase Firestore แล้ว คุณสามารถตรวจสอบสถานะการจัดส่งได้ในหน้าคำสั่งซื้อ
              </p>
            </div>
          </div>

          {confirmedOrder.paymentMethod === 'promptpay' && (
            <div className="p-5 bg-[#F7F7F5] border border-[#E2E2DC] flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-24 h-24 bg-white border border-[#E2E2DC] flex flex-col items-center justify-center shrink-0">
                <QrCode className="w-14 h-14 text-[#111315]" strokeWidth={1.5} />
                <span className="text-[10px] text-[#5C6166] mt-0.5">PromptPay</span>
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-[#111315]">ชำระเงินผ่านพร้อมเพย์</p>
                <p className="text-[#5C6166]">
                  ยอดที่ต้องชำระ{' '}
                  <span className="font-semibold text-[#111315] tabular-nums">
                    {formatTHB(confirmedOrder.total)}
                  </span>
                </p>
                <p className="text-xs text-[#5C6166]">
                  (รายการนี้เป็นการชำระเงินจำลองสำหรับร้านค้าออนไลน์ สถานะคำสั่งซื้อถูกบันทึกเป็น &ldquo;รอชำระเงิน / รอยืนยัน&rdquo;)
                </p>
              </div>
            </div>
          )}

          <div className="border-t border-[#ECECE8] pt-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111315]">สรุปรายการสินค้า</h2>
            <div className="divide-y divide-[#ECECE8]">
              {confirmedOrder.items.map((item, idx) => (
                <div key={`${item.productId}-${item.size}-${idx}`} className="py-3 flex justify-between gap-4 text-sm">
                  <div>
                    <p className="font-medium text-[#111315]">{item.name}</p>
                    <p className="text-xs text-[#5C6166]">
                      ไซส์ {item.size} · {item.color} · จำนวน {item.quantity}
                    </p>
                  </div>
                  <span className="tabular-nums font-medium text-[#111315] shrink-0">
                    {formatTHB(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#ECECE8] pt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C6166]">
                <span>วิธีชำระเงิน</span>
                <span className="text-[#111315]">{PAYMENT_LABELS[confirmedOrder.paymentMethod]}</span>
              </div>
              <div className="flex justify-between text-[#5C6166]">
                <span>จัดส่งไปยัง</span>
                <span className="text-[#111315] text-right max-w-sm">
                  {confirmedOrder.customerName} ({confirmedOrder.phone}) — {confirmedOrder.shippingAddress},{' '}
                  {confirmedOrder.province} {confirmedOrder.postalCode}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-base text-[#111315] pt-2">
                <span>ยอดรวมสุทธิ</span>
                <span className="tabular-nums">{formatTHB(confirmedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onGoToOrders}
              className="px-6 py-3 bg-[#111315] text-white text-sm font-medium hover:bg-[#2A2D31] transition-colors cursor-pointer"
            >
              ดูประวัติคำสั่งซื้อ
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-3 border border-[#E2E2DC] text-[#111315] text-sm font-medium hover:border-[#111315] transition-colors cursor-pointer"
            >
              กลับหน้าสินค้า
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg('กรุณาเข้าสู่ระบบด้วย Gmail ก่อนยืนยันคำสั่งซื้อ');
      return;
    }
    if (items.length === 0) {
      setErrorMsg('ไม่มีสินค้าในตะกร้า');
      return;
    }
    if (customerName.trim().length < 1) {
      setErrorMsg('กรุณากรอกชื่อ-นามสกุลผู้รับ');
      return;
    }
    if (phone.trim().length < BLUEPRINT_LIMITS.PHONE_MIN) {
      setErrorMsg('กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้');
      return;
    }
    if (shippingAddress.trim().length < BLUEPRINT_LIMITS.ADDRESS_MIN) {
      setErrorMsg('กรุณากรอกที่อยู่สำหรับจัดส่ง');
      return;
    }
    if (postalCode.trim().length < BLUEPRINT_LIMITS.POSTAL_MIN) {
      setErrorMsg('กรุณากรอกรหัสไปรษณีย์ให้ครบถ้วน');
      return;
    }

    setSubmitting(true);
    try {
      const order = await onSubmitOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        shippingAddress: shippingAddress.trim(),
        province: province.trim() || 'กรุงเทพมหานคร',
        postalCode: postalCode.trim(),
        note: note.trim(),
        paymentMethod,
      });
      setConfirmedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถบันทึกคำสั่งซื้อได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#5C6166] hover:text-[#111315] transition-colors mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>กลับไปเลือกสินค้า</span>
      </button>

      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111315] mb-8">
        ชำระเงินและจัดส่งสินค้า
      </h1>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E2E2DC] p-12 text-center space-y-4">
          <p className="text-base font-medium text-[#111315]">ไม่มีสินค้าในตะกร้าสำหรับการชำระเงิน</p>
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 bg-[#111315] text-white text-sm font-medium cursor-pointer"
          >
            เลือกชมสินค้า
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-[#E2E2DC] p-6 sm:p-8 space-y-8">
            {!user && (
              <div className="p-5 bg-[#F7F7F5] border border-[#E2E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#111315]">
                    เข้าสู่ระบบด้วย Gmail เพื่อสั่งซื้อ
                  </p>
                  <p className="text-xs text-[#5C6166]">
                    ระบบจะบันทึกตะกร้าสินค้า ที่อยู่ และประวัติคำสั่งซื้อไว้ในบัญชีของคุณอย่างปลอดภัย
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-5 py-2.5 bg-[#111315] text-white text-sm font-medium hover:bg-[#2A2D31] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  เข้าสู่ระบบด้วย Google
                </button>
              </div>
            )}

            {/* Shipping Info */}
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[#111315] pb-3 border-b border-[#ECECE8]">
                ข้อมูลผู้รับและที่อยู่จัดส่ง
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="chk-name" className="block text-xs font-medium text-[#111315]">
                    ชื่อ-นามสกุลผู้รับ *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="เช่น สมชาย ใจดี"
                    className="w-full h-11 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315] bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="chk-phone" className="block text-xs font-medium text-[#111315]">
                    เบอร์โทรศัพท์ *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    maxLength={BLUEPRINT_LIMITS.PHONE_MAX}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08X-XXX-XXXX"
                    className="w-full h-11 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315] bg-white tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-address" className="block text-xs font-medium text-[#111315]">
                  ที่อยู่จัดส่ง *
                </label>
                <textarea
                  id="chk-address"
                  required
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.ADDRESS_MAX}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="บ้านเลขที่ ซอย ถนน แขวง/ตำบล เขต/อำเภอ"
                  className="w-full p-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315] bg-white resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="chk-province" className="block text-xs font-medium text-[#111315]">
                    จังหวัด *
                  </label>
                  <input
                    id="chk-province"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.PROVINCE_MAX}
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full h-11 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315] bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="chk-postal" className="block text-xs font-medium text-[#111315]">
                    รหัสไปรษณีย์ *
                  </label>
                  <input
                    id="chk-postal"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.POSTAL_MAX}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="10110"
                    className="w-full h-11 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315] bg-white tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-note" className="block text-xs font-medium text-[#111315]">
                  หมายเหตุถึงผู้จัดส่ง (ถ้ามี)
                </label>
                <input
                  id="chk-note"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="เช่น โทรแจ้งก่อนเข้าส่งสินค้า"
                  className="w-full h-11 px-3 border border-[#E2E2DC] text-sm focus:outline-none focus:border-[#111315] bg-white"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-[#111315] pb-3 border-b border-[#ECECE8]">
                เลือกวิธีชำระเงิน
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'promptpay' as PaymentMethod, label: 'พร้อมเพย์ QR', icon: QrCode },
                  { id: 'cod' as PaymentMethod, label: 'เก็บเงินปลายทาง', icon: Truck },
                  { id: 'card' as PaymentMethod, label: 'บัตรเครดิต / เดบิต', icon: CreditCard },
                ].map(({ id, label, icon: Icon }) => {
                  const active = paymentMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id)}
                      className={`p-4 border text-left transition-colors cursor-pointer flex flex-col gap-2 ${
                        active
                          ? 'border-[#111315] bg-[#111315] text-white'
                          : 'border-[#E2E2DC] bg-white text-[#111315] hover:border-[#111315]'
                      }`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                      <span className="text-sm font-medium">{label}</span>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'promptpay' && (
                <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DC] text-xs text-[#5C6166] leading-relaxed">
                  ระบบจะสร้าง QR Code สำหรับสแกนชำระผ่านแอปธนาคารในหน้าถัดไปหลังยืนยันคำสั่งซื้อ
                </div>
              )}

              {paymentMethod === 'cod' && (
                <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DC] text-xs text-[#5C6166] leading-relaxed">
                  ชำระเงินสดหรือโอนกับพนักงานขนส่งเมื่อได้รับสินค้า (ยอดรวมสุทธิ{' '}
                  <span className="font-semibold text-[#111315] tabular-nums">{formatTHB(total)}</span>)
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DC] space-y-3">
                  <p className="text-xs text-[#5C6166]">
                    กรอกเพียงข้อมูลอ้างอิงสำหรับการสาธิต (ระบบไม่จัดเก็บหมายเลขบัตรจริง)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="เลขท้าย 4 หลัก"
                      className="h-10 px-3 border border-[#E2E2DC] bg-white text-sm tabular-nums focus:outline-none focus:border-[#111315]"
                    />
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="h-10 px-3 border border-[#E2E2DC] bg-white text-sm tabular-nums focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !user}
              className="w-full h-12 bg-[#111315] text-white text-sm font-semibold hover:bg-[#2A2D31] disabled:bg-[#9CA3AF] disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
            >
              {submitting ? 'กำลังบันทึกคำสั่งซื้อ...' : `ยืนยันคำสั่งซื้อ — ${formatTHB(total)}`}
            </button>
          </form>

          {/* Right Order Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#E2E2DC] p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-[#111315] pb-3 border-b border-[#ECECE8]">
              สรุปคำสั่งซื้อ ({items.reduce((s, i) => s + i.quantity, 0)} ชิ้น)
            </h2>

            <div className="divide-y divide-[#ECECE8]">
              {items.map((item) => (
                <div key={item.id} className="py-3 flex gap-3">
                  <div className="w-16 h-16 bg-[#ECECE8] shrink-0 overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#111315] truncate">{item.name}</p>
                    <p className="text-xs text-[#5C6166] mt-0.5">
                      ไซส์ {item.size} · จำนวน {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-[#111315] shrink-0">
                    {formatTHB(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#ECECE8] space-y-2 text-sm">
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
              <div className="pt-3 border-t border-[#E2E2DC] flex justify-between font-bold text-base text-[#111315]">
                <span>ยอดชำระสุทธิ</span>
                <span className="tabular-nums">{formatTHB(total)}</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
