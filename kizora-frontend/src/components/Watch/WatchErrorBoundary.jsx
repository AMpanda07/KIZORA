import React from 'react';
import { AlertCircle, RefreshCw, Bug } from 'lucide-react';

export class WatchErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('[WatchErrorBoundary] Error caught:', error, errorInfo);

    // Report to error tracking service in production
    if (process.env.NODE_ENV === 'production') {
      // window.Sentry?.captureException(error);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  render() {
    const { hasError, error, errorInfo } = this.state;
    const { animeId, episodeId, children } = this.props;

    if (!hasError) {
      return children;
    }

    return (
      <div className="min-h-screen bg-purple-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-purple-800/30 border border-purple-700/50 rounded-2xl p-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-600/20 rounded-full mb-4">
            <Bug className="w-8 h-8 text-purple-400" aria-hidden="true" />
          </div>

          <h2 className="text-xl font-bold text-white mb-2">
            Something went wrong
          </h2>

          <p className="text-purple-300 mb-4 text-sm">
            An error occurred while loading this episode.
          </p>

          {error && (
            <details className="text-left mb-4 p-3 bg-purple-900/30 rounded-lg text-xs">
              <summary className="cursor-pointer font-mono text-purple-400 mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> Error details
              </summary>
              <pre className="whitespace-pre-wrap break-all text-purple-300">
                {error.toString()}
                {errorInfo?.componentStack && (
                  <div className="mt-2 border-t border-purple-700/30 pt-2">
                    {errorInfo.componentStack.split('\n').slice(1).join('\n')}
                  </div>
                )}
              </pre>
            </details>
          )}

          <div className="flex gap-2 justify-center">
            <button
              onClick={this.handleRetry}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
            <button
              onClick={() => (window.history.back())}
              className="px-4 py-2 rounded-lg bg-purple-700/50 hover:bg-purple-700 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }
}

WatchErrorBoundary.displayName = 'WatchErrorBoundary';