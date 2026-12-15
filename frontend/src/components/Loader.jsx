import { LoaderCircle } from 'lucide-react';

export default function Loader() {
  return <div role="status" className="flex items-center justify-center gap-2 py-14 text-muted">
    <LoaderCircle size={20} className="animate-spin" /> Loading…
  </div>;
}
