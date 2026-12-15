import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRightLeft, Bell, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import api from '../services/api';
import { deadline } from '../services/resources';

const links = [['/', 'Explore'], ['/add', 'Add Item'], ['/requests', 'My Requests'], ['/dashboard', 'Dashboard']];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [alerts, setAlerts] = useState({ reminders: [] });
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let current = 0;
    async function check() {
      const sequence = ++current;
      try {
        const { data } = await api.get('/borrow/reminders');
        if (sequence !== current) return;
        setAlerts(data);
        setOffline(false);
      } catch {
        if (sequence === current) setOffline(true);
      }
    }
    check();
    const timer = setInterval(check, 60000);
    window.addEventListener('focus', check);
    window.addEventListener('borrowhub:loan-change', check);
    return () => {
      current++;
      clearInterval(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('borrowhub:loan-change', check);
    };
  }, [pathname]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <>
    <header className="border-b border-line bg-white">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-3">
        <Link to="/" className="flex items-center gap-2 py-4 text-2xl font-bold tracking-tight">
          <ArrowRightLeft className="rounded-xl bg-primary p-2 text-white" size={38}/>
          <span>Borrow<span className="text-primary">Hub</span></span>
        </Link>
        <nav className="order-last flex w-full justify-between gap-1 text-[13px] font-semibold sm:justify-center sm:gap-7 sm:text-sm lg:order-none lg:w-auto">
          {links.map(([path,title]) => <NavLink key={path} to={path} end
            className={({isActive}) => 'border-b-2 py-3 lg:py-6 ' + (isActive ? 'border-primary text-primary' : 'border-transparent text-slate-600 hover:text-primary')}>
            {title}
          </NavLink>)}
        </nav>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-9 place-items-center rounded-full bg-blue-100 text-primary" title={user.name}>
            {user.name.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}
          </span>
          <span className="hidden max-w-36 truncate sm:block">{user.name}</span>
          <button onClick={logout} aria-label="Log out" title="Log out" className="p-2 text-muted hover:text-red-600"><LogOut size={19}/></button>
        </div>
      </div>
    </header>
    <main className="wrap py-6 sm:py-8">
      <aside aria-live="polite" aria-label="Return reminders">
        {offline && <p className="problem">Return reminders could not refresh. Check My Requests for deadlines.</p>}
        {alerts.reminders.map(r => <Link key={r.id} to="/requests?tab=outgoing"
          className={'mb-4 flex items-start gap-3 rounded-xl border p-4 text-sm ' +
            (r.overdue ? 'border-red-200 bg-red-50 text-red-900' : 'border-amber-200 bg-amber-50 text-amber-950')}>
          <Bell size={19} className="shrink-0"/>
          <span className="min-w-0 break-words">
            <strong>{r.title} · {r.overdue ? 'Overdue' : 'Due within 24 hours'}</strong>
            <span className="mt-1 block">{deadline(r.dueDate)} · {r.overdue ? 'Late fee ₹' + r.lateFee : 'Avoid a late fee of ₹' + alerts.policy.dailyRate + ' per started day'}.</span>
            {r.status === 'return_requested' ? 'Awaiting lender confirmation.' : 'Arrange your return with the lender.'}
            {' '}<span className="font-semibold underline">View requests</span>
          </span>
        </Link>)}
      </aside>
      <Outlet context={alerts} />
    </main>
  </>;
}
