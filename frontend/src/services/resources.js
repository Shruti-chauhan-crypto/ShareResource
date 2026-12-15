import { useEffect, useState } from 'react';
import api from './api';

export const categories = ['Books', 'Calculators', 'Sports', 'Electronics', 'Tools', 'Project Components', 'Others'];
export const conditions = ['New', 'Like New', 'Good', 'Fair', 'Poor'];
export const message = err => err.response?.data?.message || 'Unable to connect. Please try again.';
export const day = date => new Date(date).toISOString().slice(0,10);
export const deadline = date => new Date(date).toLocaleString('en-IN', {
  day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit', timeZone:'Asia/Kolkata'
}) + ' IST';
export const formatDate = date => new Date(date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' });

export function useResource(path, load = asyncPath) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({});
  const key = path + ':' + version;
  useEffect(() => {
    if (!path) return;
    let active = true;
    load(path).then(data => {
      if (active) setResult({ key, data });
    }).catch(err => {
      if (active) setResult({ key, error: message(err) });
    });
    return () => { active = false; };
  }, [path, key, load]);
  return { ...(result.key === key ? result : {}), reload: () => setVersion(v => v + 1) };
}

async function asyncPath(path) {
  return (await api.get(path)).data;
}

export async function loadRequests(path) {
  const { requests } = await asyncPath(path);
  const ids = [...new Set(requests.flatMap(r => [r.borrower, r.lender]))];
  const names = {};
  await Promise.all(ids.map(async id => {
    names[id] = (await asyncPath('/users/' + id)).user.name;
  }));
  return requests.map(r => ({ ...r, borrowerName: names[r.borrower], lenderName: names[r.lender] }));
}
