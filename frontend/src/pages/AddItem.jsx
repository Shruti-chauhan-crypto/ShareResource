import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { categories, conditions, message, useResource } from '../services/resources';
import Loader from '../components/Loader';

export default function AddItem() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, error } = useResource(id && '/items/' + id);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const item = data?.item || {};
  const back = id ? '/dashboard' : '/';
  if (error) return <p role="alert" className="problem">{error}</p>;
  if (id && !data) return <Loader/>;
  if (id && (item.owner._id !== user._id || !['available','paused'].includes(item.status))) {
    return <p className="problem">You cannot edit this listing.</p>;
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    body.maxBorrowDays = Number(body.maxBorrowDays);
    if (!body.imageUrl) delete body.imageUrl;
    setBusy(true);
    try {
      if (id) await api.patch('/items/' + id, body);
      else await api.post('/items', body);
      navigate(back, {replace:true, state:{notice:id ? 'Listing updated.' : 'Item added to community resources.'}});
    } catch (err) {
      setProblem(message(err));
      setBusy(false);
    }
  }

  return <section className="panel mx-auto max-w-2xl p-5 sm:p-8">
    <h1 className="heading">{id ? 'Edit listing' : 'Add an item'}</h1>
    <p className="mt-2 mb-6 text-muted">Share the details your community needs to borrow this item.</p>
    <form key={id || 'new'} onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <label className="form-label sm:col-span-2">Item name<input name="title" className="field" required maxLength={120} defaultValue={item.title} placeholder="Scientific calculator"/></label>
      <label className="form-label sm:col-span-2">Description<textarea name="description" className="field" required rows={3} maxLength={2000} defaultValue={item.description} placeholder="What is included? Any special instructions?"/></label>
      {Object.entries({category:categories,condition:conditions}).map(([name, options])=>
        <label key={name} className="form-label capitalize">{name}
          <select name={name} className="field normal-case" required defaultValue={item[name] || ''}>
            <option disabled value="">Choose {name}</option>
            {options.map(o=><option key={o}>{o}</option>)}
          </select>
        </label>)}
      <label className="form-label sm:col-span-2">Image URL {item.imageUrl ? '(replace existing URL)' : '(optional)'}
        <input className="field" name="imageUrl" type="url" placeholder="https://" pattern="https?://.+" maxLength={2048} defaultValue={item.imageUrl} required={!!item.imageUrl}/>
      </label>
      <label className="form-label">Pickup location<input className="field" name="pickupLocation" maxLength={100} required defaultValue={item.pickupLocation} placeholder="Central Library"/></label>
      <label className="form-label">Maximum borrowing days<input className="field" type="number" name="maxBorrowDays" min={1} max={365} defaultValue={item.maxBorrowDays || 7} required/></label>
      {problem && <p role="alert" className="problem sm:col-span-2">{problem}</p>}
      <div className="flex justify-end gap-3 sm:col-span-2">
        <Link to={back} className="outline-btn">Cancel</Link>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : id ? 'Save changes' : 'Add item'}</button>
      </div>
    </form>
  </section>;
}
