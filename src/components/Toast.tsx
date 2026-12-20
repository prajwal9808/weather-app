import { Check, CircleAlert, Info } from 'lucide-react';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;
  const Icon = toast.tone === 'success' ? Check : toast.tone === 'error' ? CircleAlert : Info;
  return (
    <div key={toast.id} className={`toast toast--${toast.tone}`} role="status" aria-live="polite">
      <span className="toast__icon">
        <Icon size={15} strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span>{toast.text}</span>
    </div>
  );
}
