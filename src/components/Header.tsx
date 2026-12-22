import type { User } from 'firebase/auth';
import { ShoppingBag, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

export type AppView = 'store' | 'checkout' | 'orders' | 'admin';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView, category?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  currentView,
  onNavigate,
  cartCount,
  onOpenCart,
  user,
  isAdmin,
  authLoading,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView, category?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, category);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F7F5]/95 backdrop-blur-sm border-b border-[#E2E2DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => handleNav('store', 'all')}
          className="font-display text-2xl font-bold tracking-[0.06em] text-[#111315] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111315]"
        >
          SAKA
        </button>

        {/* Zone 2: 4-5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C6166]">
          <button
            type="button"
            onClick={() => handleNav('store', 'all')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
              currentView === 'store' ? 'text-[#111315] underline underline-offset-8 decoration-[#111315]' : ''
            }`}
          >
            สินค้าทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'running')}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315]"
          >
            วิ่ง
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'training')}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315]"
          >
            เทรนนิ่ง
          </button>
          <button
            type="button"
            onClick={() => handleNav('orders')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
              currentView === 'orders' ? 'text-[#111315] underline underline-offset-8 decoration-[#111315]' : ''
            }`}
          >
            คำสั่งซื้อ
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
                currentView === 'admin' ? 'text-[#C8321E] underline underline-offset-8 decoration-[#C8321E]' : 'text-[#C8321E]'
              }`}
            >
              จัดการร้าน
            </button>
          )}
        </nav>

        {/* Zone 3: Account + Primary Bag Action */}
        <div className="flex items-center gap-3 shrink-0">
          {!authLoading &&
            (user ? (
              <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-[#E2E2DC]">
                <span className="text-xs text-[#5C6166] max-w-[130px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  title="ออกจากระบบ"
                  aria-label="ออกจากระบบ"
                  className="p-1.5 text-[#5C6166] hover:text-[#111315] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="hidden sm:inline-flex items-center text-sm font-medium text-[#111315] hover:text-[#C8321E] transition-colors whitespace-nowrap shrink-0 cursor-pointer pr-2 border-r border-[#E2E2DC]"
              >
                เข้าสู่ระบบด้วย Gmail
              </button>
            ))}

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#111315] text-white text-sm font-medium hover:bg-[#2A2D31] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span className="tabular-nums">ตะกร้า ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#111315] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E2E2DC] bg-white px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav('store', 'all')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#111315] border-b border-[#ECECE8]"
          >
            สินค้าทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'running')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#111315] border-b border-[#ECECE8]"
          >
            วิ่ง
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'training')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#111315] border-b border-[#ECECE8]"
          >
            เทรนนิ่ง
          </button>
          <button
            type="button"
            onClick={() => handleNav('orders')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#111315] border-b border-[#ECECE8]"
          >
            คำสั่งซื้อของฉัน
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="block w-full text-left py-2.5 text-sm font-medium text-[#C8321E] border-b border-[#ECECE8]"
            >
              จัดการร้านค้า
            </button>
          )}
          <div className="pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#5C6166] truncate pr-3">{user.email}</span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }}
                  className="text-sm font-medium text-[#111315] whitespace-nowrap shrink-0"
                >
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignIn();
                }}
                className="w-full py-2.5 border border-[#111315] text-sm font-medium text-[#111315]"
              >
                เข้าสู่ระบบด้วย Gmail
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
