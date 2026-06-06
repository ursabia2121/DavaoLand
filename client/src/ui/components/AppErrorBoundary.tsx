import React from "react";

type AppErrorBoundaryState = {
  hasError: boolean;
  message: string;
};

export class AppErrorBoundary extends React.Component<React.PropsWithChildren, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : "Unexpected application error",
    };
  }

  componentDidCatch(error: unknown): void {
    // Keep stack trace in browser console for debugging.
    // eslint-disable-next-line no-console
    console.error("App render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="min-h-dvh bg-slate-50 px-4 py-10">
          <div className="mx-auto w-full max-w-2xl rounded-2xl border border-rose-300 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">Runtime Error</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">Something went wrong</h1>
            <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {this.state.message || "The page failed to render."}
            </p>
            <p className="mt-3 text-sm text-slate-600">Refresh the page. If it persists, share this error text.</p>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
