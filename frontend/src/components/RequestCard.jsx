import { useState, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import api from '../services/api';
import { deadline, formatDate, message } from '../services/resources';
import Badge from './Badge';
import { useOutletContext } from 'react-router-dom';

const labels = {
  approve:'Accept', reject:'Reject', cancel:'Cancel request',
  'pickup-otp':'Generate pickup OTP', 'confirm-pickup':'Confirm pickup',
  'request-return':'Request return', 'confirm-return':'Confirm return'
};

export default function RequestCard({ request:r, incoming, refresh, code, saveCode }) {
  const [busy, setBusy] = useState(false);
  const { reminders } = useOutletContext();
  const reminder = !incoming && r.status !== 'returned' && reminders.find(row => row.id === r._id);
  const fee = reminder ? reminder.lateFee : r.lateFee;
  const [error, setError] = useState('');
  const [otp, setOtp] = useState('');
  const [now, setNow] = useState(Date.now);
  const pending = r.status === 'pending';
  const approved = r.status === 'approved';
  const expired = Date.parse(r.dueDate) <= now;
  const pickup = approved && !expired && Date.parse(r.startDate) <= now;
  const validCode = code && Date.parse(code.expiresAt) > now;
  const days = (Date.parse(r.dueDate)-Date.parse(r.startDate))/86400000;

  useEffect(() => {
    if (!approved && !pending) return;
    const timer = setInterval(()=>setNow(Date.now()),1000);
    return () => clearInterval(timer);
  }, [approved, pending]);

  async function act(action) {
    if (busy) return;
    setBusy(true);
    setError('');
    const path = '/borrow/' + r._id + '/' + action;
    try {
      if (action === 'pickup-otp') {
        const { data } = await api.post(path);
        saveCode(r._id, data);
      } else {
        const { data } = await api.patch(path, action === 'confirm-pickup' ? { otp } : undefined);
        window.dispatchEvent(new Event('borrowhub:loan-change'));
        if (action === 'confirm-return' && data.request.finalLateFee > 0) {
          window.alert('Return confirmed. Final late fee: ₹' + data.request.finalLateFee + '. Settle directly with the borrower.');
        }
      }
      refresh();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  const button = (action, secondary=false) => <button className={secondary ? 'outline-btn' : 'btn'} disabled={busy}
    onClick={()=>act(action)}>{labels[action]}</button>;

  return <article className="panel flex flex-col gap-3 p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-lg font-bold">{r.item?.title || 'Removed item'}</h3>
      <div className="flex flex-wrap gap-1"><Badge status={r.status}/>{(r.overdue || reminder?.overdue) && <Badge status="overdue"/>}</div>
    </div>
    <p className="text-sm font-medium">{incoming ? 'Borrower: ' + r.borrowerName : 'Lender: ' + r.lenderName}</p>
    <p className={'text-sm ' + (r.overdue ? 'font-semibold text-red-700' : 'text-muted')}>
      {formatDate(r.startDate)} – {formatDate(r.dueDate)} · {days} {days===1?'day':'days'}
    </p>
    {['approved','borrowed','return_requested'].includes(r.status) &&
      <p className="text-sm text-slate-600">Due by {deadline(r.dueDate)}. ₹{r.dailyRate} per started late day until lender confirmation.</p>}
    {fee > 0 && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
      <strong>{r.status === 'returned' ? 'Final late fee' : 'Current late fee'} · ₹{fee}</strong>
      <p>{r.status === 'returned' ? 'Settle directly with the other participant.' : 'The fee stops when the lender confirms the return.'}</p>
    </div>}
    <p className="flex items-center gap-1 text-sm text-muted"><MapPin size={15}/>{r.item?.pickupLocation}</p>
    {r.message && <p className="rounded-lg bg-page p-3 text-sm">{r.message}</p>}
    {(pending || approved) && expired && <p className="text-sm text-red-700">Pickup window ended.</p>}
    {approved && !expired && !pickup && <p className="text-sm text-muted">Pickup opens on {formatDate(r.startDate)} UTC.</p>}
    {error && <p role="alert" className="problem">{error}</p>}
    <div className="mt-auto flex flex-wrap items-center gap-2">
      {incoming && pending && <>{!expired && button('approve')}{button('reject',true)}</>}
      {!incoming && pickup && (validCode ?
        <p className="w-full rounded-xl bg-blue-50 p-3 text-sm">Pickup OTP <strong className="text-xl tracking-widest text-primary">{code.otp}</strong>
          <br/>Show at pickup only. Expires at {new Date(code.expiresAt).toLocaleTimeString()}.</p> :
        button('pickup-otp'))}
      {!incoming && (pending || approved) && button('cancel',true)}
      {incoming && pickup && <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();act('confirm-pickup');}}>
        <input className="field mt-0 w-36 py-2" aria-label="Pickup OTP" placeholder="6-digit OTP" required inputMode="numeric"
          pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value)}/>
        <button className="btn" disabled={busy}>Confirm pickup</button>
      </form>}
      {!incoming && r.status==='borrowed' && button('request-return')}
      {incoming && r.status==='return_requested' && button('confirm-return')}
    </div>
  </article>;
}
