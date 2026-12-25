import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Something went wrong while loading the school gallery.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
        if (parsed.error) {
          readable = `Gallery sync issue (${parsed.operationType || 'operation'} on ${parsed.path || 'cloud'}): ${parsed.error}`;
        }
      } catch {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[#FDFBF7] px-4 py-10">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#1B2A49]/12 shadow-sm p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-semibold text-[#1B2A49]">
                Unable to load gallery right now
              </h1>
              <p className="text-xs sm:text-sm text-[#1B2A49]/70 break-words">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload Gallery</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
