import { useEffect } from 'react';

interface GlobalErrorHandlerProps {
  setError: (error: unknown) => void;
}

export default function GlobalErrorHandler({ setError }: GlobalErrorHandlerProps) {
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      // Resource and third-party script errors are not application crashes.
      if (!event.error && event.target instanceof Element) return;
      if (event.filename && !event.filename.startsWith(window.location.origin)) return;

      console.error('Global error:', event.error);
      setError(event.error ?? new Error(event.message || 'Unknown application error'));
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const reasonMessage =
        reason instanceof Error
          ? reason.message
          : typeof reason === 'string'
            ? reason
            : '';

      if (reasonMessage.includes('M_ID')) {
        console.warn('Third-party rejection ignored:', reasonMessage);
        event.preventDefault();
        return;
      }

      console.error('Unhandled promise rejection:', event.reason);
      setError(
        reason instanceof Error
          ? reason
          : new Error(typeof reason === 'string' ? reason : 'Unhandled promise rejection')
      );
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [setError]);

  return null;
}