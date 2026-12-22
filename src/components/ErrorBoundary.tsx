import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyText = `ไม่สามารถเชื่อมต่อข้อมูลได้: ${parsed.error}`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#F7F7F5] text-[#111315] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E2DC] p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold tracking-tight">เกิดข้อผิดพลาด</h1>
            <p className="text-sm text-[#5C6166] leading-relaxed break-words">{friendlyText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#111315] text-white text-sm font-medium hover:bg-[#2A2D31] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              โหลดหน้าใหม่อีกครั้ง
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
