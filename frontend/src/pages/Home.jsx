import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { categories, useResource } from '../services/resources';
import ItemCard from '../components/ItemCard';
import CommunityArt from '../components/CommunityArt';
import Loader from '../components/Loader';
import BorrowModal from '../components/BorrowModal';

export default function Home() {
  const { user } = useAuth();
  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.notice);
  const [selected, setSelected] = useState();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ page:1 });
  useEffect(() => {
    const timer = setTimeout(() => setFilters(old => ({ ...old, search:query.trim(), page:1 })), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const params = new URLSearchParams(Object.entries(filters).filter(([,value])=>value));
  const { data, error, reload } = useResource('/items?' + params);
  function changePage(page) {
    setFilters({ ...filters, page });
    window.scrollTo(0,0);
  }
  return <>
    <section className="flex items-center justify-between gap-4 rounded-3xl bg-blue-50 px-6 py-7 sm:px-10 md:py-4">
      <div>
        <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">Why buy when you can <span className="text-primary">borrow?</span></h1>
        <p className="mt-2 text-slate-600">Discover and share everyday resources within your community.</p>
      </div>
      <CommunityArt/>
    </section>
    {notice && <div role="status" className="notice flex justify-between gap-3">{notice}<button onClick={()=>setNotice('')}>Dismiss</button></div>}
    <div className="my-6 flex flex-wrap gap-3">
      <label className="panel flex min-h-12 w-full items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-primary sm:w-auto sm:flex-1">
        <Search size={20} className="text-muted"/>
        <input type="search" aria-label="Search resources" maxLength={100} className="min-w-0 flex-1 outline-none" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search books, tools, electronics…"/>
      </label>
      <select aria-label="Availability" className="outline-btn min-w-0 flex-1 sm:flex-none" value={filters.status || ''} onChange={e=>setFilters({...filters,status:e.target.value,page:1})}>
        <option value="">All statuses</option>
        {['Available','Reserved','Borrowed','Paused'].map(s=><option key={s} value={s.toLowerCase()}>{s}</option>)}
      </select>
      <Link className="btn" to="/add"><Plus size={18}/>Add Item</Link>
    </div>
    <div className="flex flex-wrap gap-2">
      {['All', ...categories].map(c=><button key={c} aria-pressed={(filters.category || 'All')===c}
        className="outline-btn min-h-9 rounded-full px-3 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
        onClick={()=>setFilters({...filters, category:c==='All'?'':c, page:1})}>{c}</button>)}
    </div>
    <h2 className="mt-8 mb-4 text-xl font-bold">Community resources {data && <span className="text-base font-medium text-muted">({data.total})</span>}</h2>
    {error ? <div role="alert" className="problem">{error} <button onClick={reload} className="underline">Retry</button></div> : !data ? <Loader/> :
      !data.items.length ? <p className="panel p-10 text-center text-muted">No resources found. Try another search or filter.</p> :
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data.items.map(item=><ItemCard key={item._id} item={item} mine={item.owner._id===user._id} onBorrow={setSelected}/>)}
      </div>}
    {data?.pages>1 && <div className="mt-7 flex items-center justify-center gap-4 text-sm">
      <button className="outline-btn" disabled={data.page===1} onClick={()=>changePage(data.page-1)}>Previous</button>
      {data.page} / {data.pages}
      <button className="outline-btn" disabled={data.page===data.pages} onClick={()=>changePage(data.page+1)}>Next</button>
    </div>}
    {selected && <BorrowModal item={selected} close={()=>setSelected(null)} done={()=>{
      setSelected(null); setNotice('Request sent. Track it in My Requests.'); reload(); window.scrollTo(0,0);
    }}/>}
  </>;
}
