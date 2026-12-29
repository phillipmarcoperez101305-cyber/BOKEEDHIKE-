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
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('TrailPass ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E0E5DF] rounded-xl p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-[#B91C1C] mx-auto mb-3" />
            <h1 className="font-display text-xl font-semibold text-[#18201B]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#4D5951] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Reload TrailPass
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
