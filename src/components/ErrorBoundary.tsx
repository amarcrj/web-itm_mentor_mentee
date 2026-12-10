import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  firestoreInfo: FirestoreErrorInfo | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      firestoreInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let parsed: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message) as FirestoreErrorInfo;
      if (candidate && typeof candidate.operationType === 'string') {
        parsed = candidate;
      }
    } catch {
      // Not a structured FirestoreErrorInfo string
    }

    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
      firestoreInfo: parsed,
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isQuotaError =
      this.state.errorMessage.includes('Quota exceeded') ||
      this.state.errorMessage.includes('resource-exhausted');

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-3 text-red-700 mb-4">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <h1 className="text-xl font-semibold text-slate-900">
              {isQuotaError ? 'Daily Database Quota Reached' : 'Portal Data Access Interrupted'}
            </h1>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed mb-5">
            {isQuotaError
              ? 'Firestore free-tier daily quota was exceeded. Quotas reset at midnight Pacific time.'
              : this.state.firestoreInfo
                ? `A database permission or validation check failed during ${this.state.firestoreInfo.operationType} on ${this.state.firestoreInfo.path ?? 'collection'}.`
                : this.state.errorMessage}
          </p>

          {this.state.firestoreInfo && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-5 text-xs font-mono text-slate-700 overflow-x-auto">
              <div>Operation: {this.state.firestoreInfo.operationType}</div>
              <div>Path: {this.state.firestoreInfo.path ?? 'N/A'}</div>
              <div>Reason: {this.state.firestoreInfo.error}</div>
            </div>
          )}

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Reload Portal
          </button>
        </div>
      </div>
    );
  }
}
