import { Component } from 'react'
import { LuTriangleAlert } from 'react-icons/lu'
import theme from '../../theme'

/**
 * A friendly screen if a page crashes, instead of a blank page.
 * "Try again" clears the error and draws the screen again. "Reload" restarts the app.
 * The technical detail sits behind a disclosure for anyone who needs to report it.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Screen error:', error, info)
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          background: theme.colors.bgPrimary,
          color: theme.colors.textPrimary,
          padding: theme.spacing.xl,
          boxSizing: 'border-box',
          fontFamily: theme.typography.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div className="card" style={{ width: '100%', maxWidth: 400, padding: theme.spacing.xxl, textAlign: 'center' }}>
          <span style={{ display: 'inline-grid', placeItems: 'center', width: 56, height: 56, borderRadius: theme.borderRadius.lg, background: 'var(--expense-soft)', color: 'var(--expense)', marginBottom: theme.spacing.lg }}>
            <LuTriangleAlert size={26} aria-hidden="true" />
          </span>
          <h2 style={{ fontSize: theme.typography.h3, marginBottom: theme.spacing.sm }}>Something went wrong on this screen</h2>
          <p style={{ color: 'var(--muted)', fontSize: theme.typography.body, marginBottom: theme.spacing.xl }}>
            Try again. If the problem stays, reload the app.
          </p>

          <div style={{ display: 'grid', gap: theme.spacing.sm }}>
            <button type="button" className="btn btn--primary btn--block" onClick={this.handleRetry}>
              Try again
            </button>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => window.location.reload()}>
              Reload the app
            </button>
          </div>

          <details style={{ marginTop: theme.spacing.lg, textAlign: 'left' }}>
            <summary style={{ cursor: 'pointer', color: 'var(--muted)', fontSize: theme.typography.bodySmall, minHeight: 44, display: 'flex', alignItems: 'center' }}>
              Details for support
            </summary>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: theme.typography.small, color: 'var(--expense)', marginTop: theme.spacing.sm }}>
              {String(error.message || error)}
            </pre>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: theme.typography.small, color: 'var(--faint)' }}>
              {String(error.stack || '').split('\n').slice(0, 6).join('\n')}
            </pre>
          </details>
        </div>
      </div>
    )
  }
}
