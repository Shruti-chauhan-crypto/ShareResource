import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Package, ArrowDownLeft, ArrowUpRight, Clock3, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useResource, message, loadRequests } from '../services/resources';
import { ItemImage } from '../components/ItemCard';
import RequestCard from '../components/RequestCard';
import Badge from '../components/Badge';
import Loader from '../components/Loader';

async function loadDashboard(path) {
  const [stats, mine, active] = await Promise.all([
    api.get(path), api.get('/items/mine?limit=50'), loadRequests('/borrow/active')
  ]);
  const listings = mine.data.items;
  for (let page=2; page<=mine.data.pages; page++) {
    const {data} = await api.get('/items/mine?limit=50&page='+page);
    listings.push(...data.items);
  }
  return {stats:stats.data, listings, held:active.filter(r=>r.status!=='approved')};
}

export default function Dashboard() {
  const {user} = useAuth();
  const location = useLocation();
  const {data,error,reload} = useResource('/dashboard',loadDashboard);
  const [notice,setNotice] = useState(location.state?.notice);
  const [problem,setProblem] = useState('');
  const [busy,setBusy] = useState(false);

  async function change(item, remove) {
    if (busy || (remove && !window.confirm('Delete “'+item.title+'”? This also rejects pending requests.'))) return;
    const path = '/items/'+item._id;
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      if (remove) await api.delete(path);
      else await api.patch(path+'/availability',{status:item.status==='paused'?'available':'paused'});
      setNotice(remove?'Listing deleted.':'Availability updated.');
      reload();
    } catch (err) {
      setProblem(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="problem" role="alert">{error} <button className="underline" onClick={reload}>Retry</button></p>;
  if (!data) return <Loader/>;
  const {stats, listings, held} = data;
  const counters = [
    ['My Listings', stats.totalListings, Package], ['Items Borrowed', stats.borrowedItems, ArrowDownLeft],
    ['Items Lent', stats.lentItems, ArrowUpRight], ['Pending Requests', stats.pendingIncoming + stats.pendingOutgoing, Clock3]
  ];
  return <>
    <div className="flex items-center justify-between gap-2">
      <h1 className="heading">Welcome, {user.name}</h1>
      <button className="outline-btn" aria-label="Refresh dashboard" onClick={reload}><RefreshCw size={16}/></button>
    </div>
    <div className="my-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {counters.map(([label,value,Icon])=><div key={label} className="panel p-4 sm:p-6">
        <Icon className="mb-3 text-primary"/><p className="text-sm text-muted">{label}</p>
        <strong className="text-3xl">{value}</strong>
      </div>)}
    </div>
    <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">My Listed Items</h2><Link className="btn" to="/add">Add Item</Link></div>
    {notice && <p role="status" className="notice">{notice}</p>}
    {problem && <p role="alert" className="problem">{problem}</p>}
    <div className="panel divide-y divide-line">
      {!listings.length && <p className="p-5 text-muted">You haven’t listed any items yet.</p>}
      {listings.map(item=><article key={item._id} className="flex flex-wrap items-center gap-4 p-4">
        <ItemImage item={item} small/>
        <div className="min-w-0 flex-1"><h3 className="mb-1 font-semibold">{item.title}</h3><Badge status={item.status}/></div>
        {['available','paused'].includes(item.status) && <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Link className="outline-btn" to={'/edit/'+item._id}>Edit</Link>
          <button className="outline-btn" disabled={busy} onClick={()=>change(item,false)}>{item.status==='paused'?'Resume':'Pause'}</button>
          <button className="outline-btn text-red-700" disabled={busy} onClick={()=>change(item,true)}>Delete</button>
        </div>}
      </article>)}
    </div>
    {['borrower','lender'].map(role=>{
      const records = held.filter(r=>r[role]===user._id);
      return <section key={role} className="mt-8">
        <h2 className="mb-4 text-xl font-bold">{role==='borrower'?'Currently Borrowed Items':'Currently Lent Items'}</h2>
        {!records.length && <p className="text-muted">No items in this section.</p>}
        <div className="grid gap-4 md:grid-cols-2">{records.map(r=>
          <RequestCard key={r._id} request={r} incoming={role==='lender'} refresh={reload}/>)}</div>
      </section>;
    })}
  </>;
}
