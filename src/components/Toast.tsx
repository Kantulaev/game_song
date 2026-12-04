import { Sparkles } from 'lucide-react';

export function Toast({ message }: { message: string }) {
  return (
    <div className="toast" role="status">
      <Sparkles size={15} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
