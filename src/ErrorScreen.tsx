// When the app breaks, show a short message, the error and a reload button
// instead of a blank page (T-166).

import { Component, type ReactNode } from 'react'

export class ErrorScreen extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <main className="error-screen" role="alert">
        <h1>Something went wrong.</h1>
        <p>Your food and workouts are safe. Please reload the app.</p>
        <button className="primary" onClick={() => window.location.reload()}>
          Reload
        </button>
        <p className="muted">
          <small>{error.message}</small>
        </p>
      </main>
    )
  }
}
