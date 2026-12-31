import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'An unexpected error interrupted this screen. Reload to continue.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error && parsed.operationType) {
        if (parsed.error.toLowerCase().includes('permission')) {
          friendly =
            'Your account does not currently have permission to sync this data. Please verify your email or sign in again.';
        } else {
          friendly = 'Unable to reach cloud sync right now. Your local session remains intact.';
        }
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  handleReload = (): void => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080A] px-5 text-[#F4F7FB]">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#22262F] bg-[#111318] p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#FF9F1C]/40 bg-[#FF9F1C]/15 text-[#FF9F1C]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F7FB]">
            Workspace Interrupted
          </h1>
          <p className="text-sm leading-relaxed text-[#9BA1AE]">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9F1C] px-5 py-2.5 text-sm font-semibold text-[#07080A] transition-colors hover:bg-[#FFB142]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Return to Home</span>
          </button>
        </div>
      </div>
    );
  }
}
