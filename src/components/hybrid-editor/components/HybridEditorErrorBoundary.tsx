import React from 'react';
import { RotateCcw, TriangleAlert } from 'lucide-react';

interface HybridEditorErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface HybridEditorErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Hibrit Belge & Vektör Stüdyosu için hata kalkanı.
 * Bozuk SVG, tuval/bellek hatası veya beklenmeyen render istisnalarında tüm
 * uygulamayı düşürmeden güvenli kurtarma ekranı sunar.
 */
export class HybridEditorErrorBoundary extends React.Component<
  HybridEditorErrorBoundaryProps,
  HybridEditorErrorBoundaryState
> {
  constructor(props: HybridEditorErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): HybridEditorErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir tuval hatası oluştu.',
    };
  }

  componentDidCatch(): void {
    // Sessiz yakalama; kullanıcı dostu kurtarma arayüzü state ile gösterilir.
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex h-full min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-amber-400/40 bg-[var(--bg-paper)] p-6 text-center text-[var(--text-primary)]"
        >
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
            <TriangleAlert size={24} />
          </span>
          <h2 className="text-sm font-black tracking-tight">
            Stüdyo geçici bir hata ile karşılaştı
          </h2>
          <p className="mt-1 max-w-md text-[11px] font-medium text-[var(--text-muted)]">
            {this.state.message}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="flex h-8 items-center gap-1.5 rounded-xl bg-[var(--accent-color)] px-3 text-[10px] font-black uppercase tracking-wider text-[var(--bg-primary)] hover:opacity-90"
            >
              <RotateCcw size={13} /> Yeniden Dene
            </button>
            {this.props.onReset && (
              <button
                type="button"
                onClick={this.handleReset}
                className="flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-color)] px-3 text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)] hover:border-rose-400 hover:text-rose-500"
              >
                Yeni Belge Aç
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default HybridEditorErrorBoundary;
