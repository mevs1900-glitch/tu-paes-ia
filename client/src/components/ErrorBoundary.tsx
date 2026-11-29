import { Component, type ReactNode } from "react";

interface State { error: Error | null }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="tp-wrap" style={{ paddingTop: 120, paddingBottom: 120 }}>
        <h1 className="tp-h2">Algo falló</h1>
        <p className="tp-lead" style={{ marginTop: 16 }}>Recarga la página. Tu progreso guardado no se pierde.</p>
        <button className="tp-btn" style={{ marginTop: 28 }} onClick={() => window.location.assign("/panel")}>Recargar</button>
      </main>
    );
  }
}
