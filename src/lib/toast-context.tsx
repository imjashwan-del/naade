"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

type ToastContextType = {
  showToast: (message: string) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null
  );

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-none border border-[var(--color-line)] bg-[var(--color-charcoal)] px-6 py-3.5 text-xs uppercase tracking-[0.12em] text-[var(--color-ivory)] shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
        >
          <div className="flex items-center gap-3">
            <span className="inline-block h-1.5 w-1.5 rotate-45 bg-[var(--color-gold)]" />
            <span>{toast.message}</span>
          </div>
        </aside>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return { showToast: (msg: string) => console.log(msg) };
  }
  return context;
}
