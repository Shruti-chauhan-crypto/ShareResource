import { useState } from 'react';
import { BookOpen, Calculator, Volleyball, Headphones, Wrench, Cpu, Package, Clock3, MapPin, Cable, Shirt, Ruler, Camera, CircuitBoard, PlugZap, Usb, ChessKnight } from 'lucide-react';
import Badge from './Badge';

const styles = {
  Books: [BookOpen,'bg-amber-50 text-amber-700'], Calculators: [Calculator,'bg-blue-50 text-blue-700'],
  Sports: [Volleyball,'bg-orange-50 text-orange-600'], Electronics: [Headphones,'bg-indigo-50 text-indigo-600'],
  Tools: [Wrench,'bg-teal-50 text-teal-700'], 'Project Components': [Cpu,'bg-emerald-50 text-emerald-700'],
  Others: [Package,'bg-violet-50 text-violet-600']
};
const specifics = { cable:Cable, charger:PlugZap, chess:ChessKnight, board:CircuitBoard, coat:Shirt, geometry:Ruler, tripod:Camera, usb:Usb };

export function ItemImage({ item, small = false }) {
  const [failed, setFailed] = useState('');
  const [DefaultIcon, color] = styles[item.category] || styles.Others;
  const key = Object.keys(specifics).find(word => item.title.toLowerCase().includes(word));
  const Icon = specifics[key] || DefaultIcon;
  return <div className={'grid shrink-0 place-items-center overflow-hidden ' + color + (small ? ' size-16 rounded-xl' : ' h-40')}>
    {item.imageUrl && failed !== item.imageUrl ?
      <img src={item.imageUrl} alt={item.title} className="size-full min-h-0 object-cover" referrerPolicy="no-referrer" onError={()=>setFailed(item.imageUrl)} /> :
      <Icon size={small ? 30 : 72} strokeWidth={1.4} aria-hidden="true" />}
  </div>;
}

export default function ItemCard({ item, mine, onBorrow }) {
  return <article className="panel flex flex-col overflow-hidden transition-shadow hover:shadow-md">
    <div className="relative">
      <ItemImage item={item}/>
      <div className="absolute top-3 left-3 rounded-full bg-white p-0.5"><Badge status={item.status}/></div>
    </div>
    <div className="flex grow flex-col p-5">
      <div className="text-xs font-semibold text-muted">{item.category} · {item.condition}</div>
      <h3 className="mt-1 text-lg font-bold tracking-tight">{item.title}</h3>
      <p className="mt-1 text-sm text-slate-600">By {item.owner.name}</p>
      <div className="my-4 space-y-2 text-sm text-slate-600">
        <p className="flex items-center gap-2"><MapPin className="shrink-0" size={16}/>{item.pickupLocation}</p>
        <p className="flex items-center gap-2"><Clock3 size={16}/>Up to {item.maxBorrowDays} days</p>
      </div>
      {mine ? <p className="mt-auto rounded-xl bg-slate-50 py-2.5 text-center text-sm font-medium text-muted">Your listing</p> :
        <button disabled={item.status !== 'available'} onClick={()=>onBorrow(item)} className="btn mt-auto disabled:bg-slate-500">
          {item.status === 'available' ? 'Borrow Now' : 'Unavailable'}
        </button>}
    </div>
  </article>;
}
