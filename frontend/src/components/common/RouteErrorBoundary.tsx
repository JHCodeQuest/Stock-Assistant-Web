import React from 'react';
import { Link } from 'react-router-dom';

const RELOAD_FLAG = 'chunk_reload_attempted';

function isChunkLoadError(error: unknown): boolean {
  const name = (error as { name?: string })?.name ?? '';
  const message = (error as { message?: string })?.message ?? '';
  return name === 'ChunkLoadError' || /Loading (CSS )?chunk [\w-]+ failed/i.test(message);
}

interface Props {
  children: React.ReactNode;
}

interface State {
  error: unknown;
}

// Keeps one broken page from blanking the whole app.
class RouteErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown) {
    console.error('Page failed to render:', error);
    // A stale tab after a redeploy can request chunk files that no longer exist.
    // Reload once to pick up the new build.
    if (isChunkLoadError(error) && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      window.location.reload();
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="max-w-lg mx-auto mt-12 bg-white p-8 rounded-lg shadow-md text-center" role="alert">
          <h1 className="text-2xl font-bold mb-2">This page couldn't load</h1>
          <p className="text-gray-600 mb-6">
            Something went wrong on this page. The rest of the app still works.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Reload
            </button>
            <Link
              to="/"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-800 hover:bg-gray-50"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default RouteErrorBoundary;
