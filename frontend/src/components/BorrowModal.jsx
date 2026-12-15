import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { useOutletContext } from 'react-router-dom';
import { day, message } from '../services/resources';

export default function BorrowModal({ item, close, done }) {
  const ref = useRef(null);
  const { policy } = useOutletContext();
  const today = day(Date.now());
  const [start, setStart] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const after = days => day(Date.parse(start || today) + days * 86400000);
  useEffect(() => { ref.current.showModal(); }, []);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (!body.message.trim()) delete body.message;
    if (start < day(Date.now()) || body.dueDate <= start || body.dueDate > after(item.maxBorrowDays)) {
      return setError('Check your dates and maximum borrowing period.');
    }
    setBusy(true);
    try {
      await api.post('/borrow', { ...body, item:item._id });
      done();
    } catch (err) {
      setError(err.response?.status===409 ? 'This item is unavailable or you already have a pending request.' : message(err));
      setBusy(false);
    }
  }

  return <dialog ref={ref} aria-labelledby="borrow-title" className="panel w-[min(94vw,510px)] p-6 text-ink"
    onCancel={e=>busy ? e.preventDefault() : close()}>
    <h2 id="borrow-title" className="heading break-words">Borrow {item.title}</h2>
    <p className="mt-2 text-sm text-muted">{item.owner.name} · {item.pickupLocation} · Max {item.maxBorrowDays} days</p>
    <p className="my-4 line-clamp-4 text-sm break-words">{item.description}</p>
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="form-label">Start date<input className="field" required type="date" name="startDate" min={today} value={start} onChange={e=>setStart(e.target.value)}/></label>
        <label className="form-label">Return date<input className="field" required type="date" name="dueDate" min={after(1)} max={after(item.maxBorrowDays)}/></label>
      </div>
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
        {policy ? <>Return by 5:30 am IST (00:00 UTC) on the return date. A late fee of ₹{policy.dailyRate} applies for each started 24-hour period until the lender confirms return.</> : 'Waiting for late fee details…'}
      </p>
      <label className="form-label">Message (optional)<textarea className="field" rows={3} maxLength={500} name="message"/></label>
      {error && <p role="alert" className="problem">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="outline-btn" disabled={busy} onClick={close}>Cancel</button>
        <button className="btn" disabled={busy || !policy || item.status!=='available'}>{busy?'Sending…':'Confirm Request'}</button>
      </div>
    </form>
  </dialog>;
}
