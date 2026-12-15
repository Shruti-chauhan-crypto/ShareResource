import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, ArrowRightLeft, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Field({ label, icon: Icon, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={props.name} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className="flex items-center gap-3 rounded-xl border border-slate-300 px-3.5 text-muted focus-within:border-primary focus-within:ring-3 focus-within:ring-blue-100">
        <Icon size={18} aria-hidden="true" />
        <input {...props} id={props.name} required type={visible ? 'text' : type}
          className="h-12 min-w-0 flex-1 text-base text-ink outline-none placeholder:text-slate-400" />
        {type === 'password' && (
          <button type="button" className="p-1 hover:text-primary" onClick={() => setVisible(!visible)}
            aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthForm({ registering = false }) {
  const { user, login, register, error } = useAuth();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const { name, email, password, confirm, inviteCode } = Object.fromEntries(new FormData(event.currentTarget));
    if (registering && password !== confirm) return setFeedback('Passwords do not match.');
    if (new TextEncoder().encode(password).length > 72) return setFeedback('Password must be at most 72 bytes.');
    setBusy(true);
    setFeedback('');
    try {
      if (registering) await register({ name: name.trim(), email: email.trim(), password, inviteCode: inviteCode.trim() });
      else await login({ email: email.trim(), password });
    } catch (err) {
      setFeedback(err.response?.status === 409 ? 'This email is already registered. Sign in instead.'
        : err.response?.data?.message || 'Unable to connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8">
      <div className="w-full max-w-[448px]">
        <div className="mb-7 flex items-center justify-center gap-2.5 text-[28px] font-bold tracking-tight">
          <span className="rounded-xl bg-primary p-2.5 text-white"><ArrowRightLeft size={24} /></span>
          <span>Borrow<span className="text-primary">Hub</span></span>
        </div>
        <section className="rounded-3xl border border-line bg-white px-6 py-8 shadow-[0_10px_40px_rgba(15,23,42,0.055)] sm:px-9">
          <h1 className="text-center text-[28px] font-bold tracking-tight">{registering ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1 text-center text-[15px] text-muted">{registering ? 'Join your community with an invitation code.' : 'Sign in to your BorrowHub account.'}</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            {registering && <Field name="name" label="Full name" icon={UserRound} autoComplete="name" maxLength={80} pattern=".*\S.*" placeholder="Enter your full name" />}
            <Field name="email" label="Email address" icon={Mail} type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" />
            <Field name="password" label="Password" icon={LockKeyhole} type="password" minLength={8}
              autoComplete={registering ? 'new-password' : 'current-password'} placeholder={registering ? 'At least 8 characters' : 'Enter your password'} />
            {registering && <>
              <Field name="confirm" label="Confirm password" type="password" autoComplete="new-password" icon={LockKeyhole} placeholder="Repeat your password" />
              <Field name="inviteCode" label="Community invitation code" icon={KeyRound} maxLength={64} pattern=".*\S.*" placeholder="Enter your invitation code" />
            </>}
            {(feedback || error) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{feedback || error}</p>}
            <button disabled={busy} className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60">
              {busy ? <LoaderCircle className="animate-spin" size={19} /> : null}
              {registering ? 'Create account' : 'Sign in'}
              {!busy && <ArrowRight size={18} />}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            {registering ? 'Already have an account? ' : 'New to BorrowHub? '}
            <Link className="font-semibold text-primary hover:underline" to={registering ? '/login' : '/register'}>
              {registering ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </section>
        <p className="mt-6 text-center text-sm text-muted">Borrow what you need. Share what you have.</p>
      </div>
    </main>
  );
}
