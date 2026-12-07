import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto my-16 max-w-md rounded-3xl bg-white p-8 text-center shadow-soft">
        <h1 className="text-2xl font-extrabold">Something went wrong / कुछ गड़बड़ हो गई</h1>
        <button onClick={() => window.location.assign('/')} className="mt-6 min-h-12 rounded-2xl bg-brand-700 px-6 font-bold text-white">
          Reload / फिर से खोलें
        </button>
      </div>
    )
  }
}
