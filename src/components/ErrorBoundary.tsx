import { Component, ErrorInfo, ReactNode } from 'react';
import { Moon, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Onverwachte fout in de app:', error.message, info.componentStack);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#1F1B2E] p-6 text-[#EFE6DF]">
          <div className="w-full max-w-md rounded-3xl border border-[#C8B6E2]/25 bg-[#29233C] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8B4BC]/18 text-[#E8B4BC]">
              <Moon className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-bold">Even rustig opnieuw laden</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#CEC3D7]">
              Er ging iets onverwachts mis met het laden of opslaan. Controleer je internetverbinding
              en probeer het opnieuw.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-6 py-2.5 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Opnieuw laden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
