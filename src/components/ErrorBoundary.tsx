import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  isChunkLoadError,
  tryRecoverFromChunkError,
} from '../utils/chunkRecovery';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '發生未預期的顯示錯誤',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught UI error:', error, info);
    if (isChunkLoadError(error)) {
      tryRecoverFromChunkError();
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="mx-auto my-8 max-w-xl px-4">
        <div className="rounded-3xl border-2 border-rose-200 bg-white p-6 text-center shadow-md sm:p-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-2xl">
            🛠️
          </div>
          <h2 className="text-xl font-black text-slate-800">
            畫面遇到一點小狀況
          </h2>
          <p className="mt-2 text-sm font-medium text-slate-600">
            不用擔心，你的學習紀錄已安全保存在本機。可以先試著重新載入這個畫面。
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                this.setState({ hasError: false, errorMessage: '' })
              }
              className="btn-3d rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-900 shadow-[0_3px_0_#d97706] hover:bg-amber-300"
            >
              重試
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-black text-slate-700 hover:bg-slate-50"
            >
              重新整理
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
