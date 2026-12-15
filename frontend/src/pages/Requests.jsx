import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import RequestCard from '../components/RequestCard';
import Loader from '../components/Loader';
import { useResource, loadRequests } from '../services/resources';

export default function Requests() {
  const [params, setParams] = useSearchParams();
  const incoming = params.get('tab') !== 'outgoing';
  const {data,error,reload} = useResource('/borrow/' + (incoming ? 'incoming' : 'outgoing'),loadRequests);
  const [codes,setCodes] = useState({});
  return <>
    <div className="flex items-center justify-between">
      <h1 className="heading">My Requests</h1>
      <button className="outline-btn" onClick={reload}><RefreshCw size={16}/>Refresh</button>
    </div>
    <div className="my-6 flex gap-4 border-b border-line sm:gap-8">
      {['Incoming','Outgoing'].map(label=><button key={label} aria-pressed={incoming===(label==='Incoming')}
        className="border-b-2 border-transparent pb-3 text-sm font-semibold text-muted aria-pressed:border-primary aria-pressed:text-primary"
        onClick={()=>setParams({tab:label.toLowerCase()})}>{label} Requests</button>)}
    </div>
    {error ? <p className="problem" role="alert">{error}</p> : !data ? <Loader/> :
      !data.length ? <p className="panel p-10 text-center text-muted">No {incoming?'incoming':'outgoing'} requests yet.</p> :
      <div className="grid gap-4 md:grid-cols-2">
        {data.map(r=><RequestCard key={r._id} request={r} incoming={incoming} refresh={reload} code={codes[r._id]}
          saveCode={(id,code)=>setCodes(old=>({...old,[id]:code}))}/>)}
      </div>}
  </>;
}
