const colors = {
  available: 'bg-green-50 text-green-700', approved:'bg-blue-50 text-blue-700',
  reserved:'bg-blue-50 text-blue-700', pending:'bg-amber-50 text-amber-800',
  borrowed:'bg-purple-50 text-purple-700', overdue:'bg-red-50 text-red-700',
  return_requested:'bg-orange-50 text-orange-800', returned:'bg-green-50 text-green-700'
};

export default function Badge({ status }) {
  return <span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ' + (colors[status] || 'bg-slate-100 text-slate-700')}>
    <span className="size-1.5 rounded-full bg-current" />{status.replaceAll('_',' ')}
  </span>;
}
