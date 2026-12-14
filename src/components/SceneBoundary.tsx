import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; fallback: ReactNode; onFailure?: () => void }

// A compra continua mesmo se o navegador não conseguir abrir o contexto WebGL.
export class SceneBoundary extends Component<Props> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure?.()
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
