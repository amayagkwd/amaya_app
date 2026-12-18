import { Component } from 'react'
import theme from '../../theme'

/**
 * Shows the error message on screen if a page crashes, instead of a blank page.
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

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div style={{
        minHeight: '100vh',
        background: theme.colors.bgPrimary,
        color: theme.colors.textPrimary,
        padding: theme.spacing.xl,
        boxSizing: 'border-box',
        fontFamily: theme.typography.fontFamily
      }}>
        <h2 style={{ marginTop: 0, fontSize: theme.typography.h5 }}>Something went wrong on this screen</h2>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: theme.typography.caption, color: theme.colors.accentPink }}>
          {String(error.message || error)}
        </pre>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: '10px', color: theme.colors.textMuted }}>
          {String(error.stack || '').split('\n').slice(0, 6).join('\n')}
        </pre>
        <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', marginTop: theme.spacing.lg }}>
          Reload
        </button>
      </div>
    )
  }
}
