import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع أثناء تشغيل الصفحة.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F1E9] p-6 text-center">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DACB] bg-[#FFFDF9] p-8 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#B91C1C]">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-xl font-extrabold text-[#241614]">
              حدث خطأ مؤقت في العرض
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#665852]">
              نعتذر عن هذا الخلل. يمكنك إعادة تحميل الصفحة للمتابعة بشكل طبيعي.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#611624] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#450D17]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>إعادة تحميل الصفحة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
