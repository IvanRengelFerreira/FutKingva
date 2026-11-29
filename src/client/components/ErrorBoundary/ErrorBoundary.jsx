import { Component } from 'react';

// Si una página falla al pintarse (un dato inesperado), en vez de dejar la web en blanco se enseña un aviso
// con la opción de volver a intentarlo; la navbar y el pie siguen funcionando (va alrededor de cada página).
// Los errores de la API no llegan aquí: los trata cada página con ErrorState.
// Uso (Layout): <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>  → al cambiar de página se reinicia
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    // Para quien depure: el error y en qué componente ha pasado
    console.error('[web] Error al pintar la página:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="placeholder" role="alert">
        <h1>Algo ha fallado al mostrar esta página</h1>
        <p>
          Puede ser un dato que no esperábamos.{' '}
          <button type="button" className="error-boundary__retry" onClick={() => this.setState({ failed: false })}>
            Volver a intentarlo
          </button>{' '}
          o <a href="#/">ir a Inicio</a>.
        </p>
      </section>
    );
  }
}
