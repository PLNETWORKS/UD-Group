import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Sanctum ErrorBoundary caught:', error, info.componentStack);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="sanctum-error-boundary" role="alert">
        <div className="sanctum-error-card">
          <div className="sanctum-error-kicker">AJEDREZ DE STEPHEN 3D</div>
          <h1 className="sanctum-error-title">Interrupción en el Santuario</h1>
          <p className="sanctum-error-desc">
            Se produjo un error inesperado al sincronizar la sesión. Puedes recargar la partida de
            forma segura.
          </p>
          <button
            type="button"
            className="hud-btn primary sanctum-error-btn"
            onClick={this.handleReload}
          >
            Recargar Santuario
          </button>
        </div>
      </div>
    );
  }
}
