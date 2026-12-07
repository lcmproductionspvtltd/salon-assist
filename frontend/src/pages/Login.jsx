import { ArrowLeft, ArrowRight, Briefcase, Loader2, Lock, Mail, UserPlus } from '../icons';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from '../router';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { fileToDataUrl } from '../lib/utils';

const input = 'w-full px-4 py-3.5 rounded-2xl border border-gray-200 dark:border-slate-700 font-semibold text-sm focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-sm transition placeholder:text-gray-400';
const label = 'block text-xs font-extrabold text-gray-700 dark:text-gray-300';
const heading = 'text-3xl font-black bg-gradient-to-r from-gray-900 via-brand-600 to-accent-600 dark:from-white dark:via-brand-400 dark:to-accent-400 bg-clip-text text-transparent tracking-tight';
const primaryBtn = 'w-full py-4 bg-gradient-to-r from-brand-600 via-rose-500 to-accent-600 hover:opacity-95 disabled:opacity-60 text-white font-black rounded-2xl shadow-xl shadow-brand-500/30 transition text-sm animate-gradient flex items-center justify-center gap-2 cursor-pointer transform active:scale-[0.99]';
const greenBtn = 'flex-1 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 disabled:opacity-60 text-white font-black rounded-2xl shadow-xl transition text-sm cursor-pointer flex items-center justify-center gap-2';
const backBtn = 'py-3.5 px-5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 font-extrabold rounded-2xl text-xs transition cursor-pointer';
const fileInput = 'w-full text-xs text-gray-500 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-brand-50 file:text-brand-700 dark:file:bg-brand-950 dark:file:text-brand-300 cursor-pointer';

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.1 8.9 5 12 5z" /><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" /><path fill="#FBBC05" d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.7s.2-2 .4-2.7L1.6 6.4C.6 8.4 0 10.6 0 13s.6 4.6 1.6 6.6l3.7-2.9z" /><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5.3L1.6 15.6C3.5 19.4 7.4 23 12 23z" /></svg>
);
const AppleIcon = () => (
  <svg className="w-4 h-4 shrink-0 fill-current text-gray-900 dark:text-white" viewBox="0 0 24 24"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.95 5.75c.57-.69.96-1.65.86-2.61-.84.04-1.87.57-2.45 1.26-.53.62-.99 1.62-.87 2.57.94.07 1.89-.47 2.46-1.22z" /></svg>
);

function Field({ text, children }) {
  return <div className="space-y-1">{text && <label className={label}>{text}</label>}{children}</div>;
}

function IconInput({ Icon, ...props }) {
  return (
    <div className="relative group">
      <Icon className="w-4 h-4 text-gray-400 absolute left-4 top-3.5 group-focus-within:text-brand-500 transition" />
      <input {...props} className={input.replace('px-4', 'pl-11 pr-4')} />
    </div>
  );
}

function OtpBox({ phone, value, onChange, devHint, onResend }) {
  return (
    <div className="bg-brand-50/70 dark:bg-slate-800/70 p-4 rounded-2xl border border-brand-200 dark:border-slate-700 space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-black text-brand-600 uppercase tracking-widest">OTP Verification</label>
        <button type="button" onClick={onResend} className="text-[10px] font-black text-brand-600 hover:underline">Resend</button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Enter the code sent to <span className="font-bold text-gray-900 dark:text-white">{phone}</span>
        {devHint && <> (demo code: <span className="font-bold text-gray-900 dark:text-white">{devHint}</span>)</>}
      </p>
      <input value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} inputMode="numeric" placeholder="••••" className="w-full text-center px-4 py-3.5 rounded-2xl border-2 border-brand-500 font-black text-xl tracking-[0.5em] focus:outline-none bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-sm" />
    </div>
  );
}

function SocialButtons({ role, onDone }) {
  const { showToast } = useApp();
  const go = async (provider) => {
    try {
      onDone(await api.post('/api/auth/social', { provider, role }), `Successfully authenticated with ${provider}!`);
    } catch (e) {
      showToast(e.message);
    }
  };
  const cls = 'w-full py-3 px-3 rounded-2xl border border-gray-200 dark:border-slate-700 hover:border-brand-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm cursor-pointer truncate';
  return (
    <div className="grid grid-cols-2 gap-3 pt-2">
      <button type="button" onClick={() => go('Google')} className={cls}><GoogleIcon /><span className="truncate">Google</span></button>
      <button type="button" onClick={() => go('Apple')} className={cls}><AppleIcon /><span className="truncate">Apple</span></button>
    </div>
  );
}

function useOtp() {
  const { showToast } = useApp();
  const [dev, setDev] = useState('');
  const send = async (phone) => {
    try {
      const res = await api.post('/api/auth/otp', { phone });
      setDev(res.dev_otp || '');
      showToast('Verification code sent!');
      return res.dev_otp || '';
    } catch (e) {
      showToast(e.message);
      return null;
    }
  };
  return { dev, send };
}

/* ------------------------------------------------------------- customer */

function CustomerLogin({ onSwitch, onDone }) {
  const { showToast } = useApp();
  const [form, setForm] = useState({ email: 'name@example.com', password: 'password123' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const session = await api.post('/api/auth/login', { ...form, role: 'customer' });
      onDone(session, `Successfully signed in as ${session.user.name}!`);
    } catch (err) {
      showToast(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5 text-center sm:text-left">
        <h2 className={heading}>Welcome Back.</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Access your beauty, wellness, and bookings instantly.</p>
      </div>
      <div className="space-y-4 pt-1">
        <Field text="Enter your email address">
          <IconInput Icon={Mail} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
        </Field>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className={label}>Enter your password</label>
            <a href="#" onClick={(e) => { e.preventDefault(); showToast('Password reset link sent!'); }} className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline">Forget password?</a>
          </div>
          <IconInput Icon={Lock} type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="atleast 8 characters" />
        </div>
        <button disabled={busy} className={`${primaryBtn} mt-2`}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}<span>Log in to Account</span> <ArrowRight className="w-4 h-4" />
        </button>
        <SocialButtons role="customer" onDone={onDone} />
        <div className="text-center pt-3">
          <span className="text-xs text-gray-500 font-medium">Don’t have an account? </span>
          <button type="button" onClick={onSwitch} className="text-xs font-black text-brand-600 dark:text-brand-400 hover:underline">Register Now</button>
        </div>
      </div>
    </form>
  );
}

const PREFS = [['Hair Styling', 'Hair & Styling'], ['Nails & Beauty', 'Nails & Beauty'], ['Skincare', 'Skincare & Facial'], ['Spa & Massage', 'Spa & Massage'], ['Car Care', 'Car Care'], ['Home Services', 'Home Services'], ['Pet Grooming', 'Pet Grooming']];

function CustomerRegister({ onSwitch, onDone }) {
  const { showToast } = useApp();
  const otp = useOtp();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', gender: '', dob: '', city: '', pincode: '', avatar_url: null, preferred_services: [], otp: '', terms: false });
  const set = (key) => (e) => setF((s) => ({ ...s, [key]: e.target.value }));

  const next = async (n) => {
    if (n === 2 && step === 1) {
      if (!f.name || !f.email || !f.phone || !f.password) return showToast('Please fill in all required fields in Step 1.');
      if (f.password.length < 8) return showToast('Password must be at least 8 characters.');
      if (f.password !== f.confirm) return showToast('Passwords do not match!');
    }
    if (n === 3 && step === 2) {
      if (!f.city) return showToast('Please enter your Location / City.');
      const code = await otp.send(f.phone);
      if (code === null) return undefined;
      if (code) setF((s) => ({ ...s, otp: code }));
    }
    return setStep(n);
  };

  const submit = async () => {
    if (!f.terms) return showToast('You must accept the Terms & Conditions.');
    setBusy(true);
    try {
      const { confirm, terms, ...body } = f;
      const session = await api.post('/api/auth/register', { ...body, dob: f.dob || null, gender: f.gender || null });
      onDone(session, `Welcome ${session.user.name}! Your account has been created successfully.`);
    } catch (e) {
      showToast(e.message);
      setBusy(false);
    }
    return undefined;
  };

  const labels = { 1: 'Step 1: Personal Details', 2: 'Step 2: Location & Preferences', 3: 'Step 3: Verification & Terms' };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5 text-center sm:text-left">
        <h2 className={heading}>Create Account.</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium flex items-center justify-between">
          <span>{labels[step]}</span>
          <span className="font-black text-brand-600 bg-brand-50 dark:bg-brand-950 px-2.5 py-0.5 rounded-full">{step} of 3</span>
        </p>
      </div>

      {step === 1 && (
        <div className="space-y-3.5 pt-1">
          <Field text="Full Name (Required)"><input value={f.name} onChange={set('name')} placeholder="Alex Johnson" className={input} /></Field>
          <Field text="Email Address (Required)"><input type="email" value={f.email} onChange={set('email')} placeholder="alex@example.com" className={input} /></Field>
          <Field text="Mobile Number (Required)"><input type="tel" value={f.phone} onChange={set('phone')} placeholder="+971 50 123 4567" className={input} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field text="Password"><input type="password" value={f.password} onChange={set('password')} placeholder="••••••••" className={input} /></Field>
            <Field text="Confirm"><input type="password" value={f.confirm} onChange={set('confirm')} placeholder="••••••••" className={input} /></Field>
          </div>
          <div className="pt-2">
            <button onClick={() => next(2)} className={primaryBtn}><span>Continue to Step 2</span> <ArrowRight className="w-4 h-4" /></button>
          </div>
          <div className="text-center pt-2">
            <span className="text-xs text-gray-500 font-medium">Already have an account? </span>
            <button onClick={onSwitch} className="text-xs font-black text-brand-600 dark:text-brand-400 hover:underline">Log in</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3.5 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <Field text="Gender">
              <select value={f.gender} onChange={set('gender')} className={`${input} text-xs px-3.5 cursor-pointer`}>
                <option value="">Select Gender</option><option>Male</option><option>Female</option><option>Other</option>
              </select>
            </Field>
            <Field text="Date of Birth"><input type="date" value={f.dob} onChange={set('dob')} className={`${input} text-xs px-3.5 cursor-pointer`} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field text="City *"><input value={f.city} onChange={set('city')} placeholder="Dubai" className={input} /></Field>
            <Field text="Pincode"><input value={f.pincode} onChange={set('pincode')} placeholder="Postal" className={input} /></Field>
          </div>
          <Field text="Profile Photo">
            <input type="file" accept="image/*" className={fileInput} onChange={async (e) => { const file = e.target.files[0]; if (file) { const url = await fileToDataUrl(file, 256); setF((s) => ({ ...s, avatar_url: url })); } }} />
          </Field>
          <Field text="Preferred Services">
            <div className="flex flex-wrap gap-2">
              {PREFS.map(([value, text]) => {
                const on = f.preferred_services.includes(value);
                return (
                  <button key={value} type="button" onClick={() => setF((s) => ({ ...s, preferred_services: on ? s.preferred_services.filter((x) => x !== value) : [...s.preferred_services, value] }))} className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition ${on ? 'border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-600' : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300'}`}>
                    {text}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="flex items-center gap-3 pt-2">
            <button onClick={() => setStep(1)} className={backBtn}>← Back</button>
            <button onClick={() => next(3)} className="flex-1 py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white font-black rounded-2xl shadow-lg transition text-sm animate-gradient cursor-pointer">Continue to Verification →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 pt-1">
          <OtpBox phone={f.phone} value={f.otp} onChange={(v) => setF((s) => ({ ...s, otp: v }))} devHint={otp.dev} onResend={async () => { const c = await otp.send(f.phone); if (c) setF((s) => ({ ...s, otp: c })); }} />
          <div className="flex items-center gap-3 pt-1">
            <input type="checkbox" id="reg-terms" checked={f.terms} onChange={(e) => setF((s) => ({ ...s, terms: e.target.checked }))} className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer" />
            <label htmlFor="reg-terms" className="text-xs font-extrabold text-gray-700 dark:text-gray-300 cursor-pointer">I agree to Terms &amp; Conditions and Privacy Policy *</label>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button onClick={() => setStep(2)} className={backBtn}>← Back</button>
            <button onClick={submit} disabled={busy} className={greenBtn}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Sign Up &amp; Create Account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- business */

function BusinessLogin({ onSwitch, onDone }) {
  const { showToast } = useApp();
  const [form, setForm] = useState({ email: 'partner@luxeglow.com', password: 'partner123' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onDone(await api.post('/api/auth/login', { ...form, role: 'business' }), 'Successfully signed in to Business Partner Dashboard!');
    } catch (err) {
      showToast(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5 text-center sm:text-left">
        <span className="px-3 py-1 rounded-full bg-accent-50 dark:bg-accent-950 text-accent-600 text-[10px] font-black uppercase tracking-wider">Business Portal</span>
        <h3 className={heading}>Business Partner.</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Manage bookings, services, staff, slots and revenue for your business.</p>
      </div>
      <div className="space-y-4 pt-1">
        <Field text="Enter your business email">
          <IconInput Icon={Mail} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
        </Field>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className={label}>Enter your password</label>
            <a href="#" onClick={(e) => { e.preventDefault(); showToast('Password reset link sent!'); }} className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline">Forget password?</a>
          </div>
          <IconInput Icon={Lock} type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="atleast 8 characters" />
        </div>
        <button disabled={busy} className={`${primaryBtn} mt-2`}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}<span>Log in to Partner Account</span> <ArrowRight className="w-4 h-4" />
        </button>
        <SocialButtons role="business" onDone={onDone} />
        <div className="text-center pt-3">
          <span className="text-xs text-gray-500 font-medium">Don’t have a business account? </span>
          <button type="button" onClick={onSwitch} className="text-xs font-black text-brand-600 dark:text-brand-400 hover:underline">Register Business</button>
        </div>
      </div>
    </form>
  );
}

function BusinessRegister({ onSwitch, onDone }) {
  const { showToast } = useApp();
  const otp = useOtp();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ business_name: '', email: '', phone: '', password: '', confirm: '', business_type: 'Salon', city: '', pincode: '', photo_url: null, otp: '', terms: false });
  const set = (key) => (e) => setF((s) => ({ ...s, [key]: e.target.value }));

  const toStep2 = async () => {
    if (!f.business_name || !f.email || !f.phone || !f.password) return showToast('Please fill in all required fields in Step 1.');
    if (f.password.length < 8) return showToast('Password must be at least 8 characters.');
    if (f.password !== f.confirm) return showToast('Passwords do not match!');
    const code = await otp.send(f.phone);
    if (code === null) return undefined;
    if (code) setF((s) => ({ ...s, otp: code }));
    return setStep(2);
  };

  const submit = async () => {
    if (!f.city) return showToast('Please enter business name and city.');
    if (!f.terms) return showToast('You must accept the Terms & Conditions.');
    setBusy(true);
    try {
      const { confirm, terms, ...body } = f;
      onDone(await api.post('/api/auth/register-business', body), `Business account for "${f.business_name}" created successfully!`);
    } catch (e) {
      showToast(e.message);
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5 text-center sm:text-left">
        <h3 className={heading}>Register Business.</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium flex items-center justify-between">
          <span>{step === 1 ? 'Step 1: Business Details' : 'Step 2: Location & Verification'}</span>
          <span className="font-black text-brand-600 bg-brand-50 dark:bg-brand-950 px-2.5 py-0.5 rounded-full">{step} of 2</span>
        </p>
      </div>

      {step === 1 ? (
        <div className="space-y-3.5 pt-1">
          <Field text="Business Name (Required)"><input value={f.business_name} onChange={set('business_name')} placeholder="Luxe Glow Studio" className={input} /></Field>
          <Field text="Business Email (Required)"><input type="email" value={f.email} onChange={set('email')} placeholder="partner@example.com" className={input} /></Field>
          <Field text="Mobile Number (Required)"><input type="tel" value={f.phone} onChange={set('phone')} placeholder="+971 50 123 4567" className={input} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field text="Password"><input type="password" value={f.password} onChange={set('password')} placeholder="••••••••" className={input} /></Field>
            <Field text="Confirm"><input type="password" value={f.confirm} onChange={set('confirm')} placeholder="••••••••" className={input} /></Field>
          </div>
          <button onClick={toStep2} className={`${primaryBtn} mt-2`}><span>Continue to Location &amp; Details</span> <ArrowRight className="w-4 h-4" /></button>
          <div className="text-center pt-2">
            <span className="text-xs text-gray-500 font-medium">Already a partner? </span>
            <button onClick={onSwitch} className="text-xs font-black text-brand-600 dark:text-brand-400 hover:underline">Log in</button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5 pt-1">
          <Field text="Business Type">
            <select value={f.business_type} onChange={set('business_type')} className={`${input} text-xs px-3.5 cursor-pointer`}>
              <option value="Salon">Salon &amp; Hair Studio</option>
              <option value="Nails">Nail Bar &amp; Beauty Studio</option>
              <option value="Spa">Spa &amp; Wellness Center</option>
              <option value="Automotive">Car Care &amp; Garage</option>
              <option value="Home Services">Home Services (plumbing, electrical, AC, cleaning)</option>
              <option value="Pet Grooming">Pet Grooming</option>
              <option value="Other">Other Appointment Business</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field text="Location / City *"><input value={f.city} onChange={set('city')} placeholder="Dubai" className={input} /></Field>
            <Field text="Area / Pincode"><input value={f.pincode} onChange={set('pincode')} placeholder="Postal" className={input} /></Field>
          </div>
          <Field text="Business Photo">
            <input type="file" accept="image/*" className={fileInput} onChange={async (e) => { const file = e.target.files[0]; if (file) { const url = await fileToDataUrl(file, 1024); setF((s) => ({ ...s, photo_url: url })); } }} />
          </Field>
          <OtpBox phone={f.phone} value={f.otp} onChange={(v) => setF((s) => ({ ...s, otp: v }))} devHint={otp.dev} onResend={async () => { const c = await otp.send(f.phone); if (c) setF((s) => ({ ...s, otp: c })); }} />
          <div className="flex items-center gap-3 pt-1">
            <input type="checkbox" id="biz-terms" checked={f.terms} onChange={(e) => setF((s) => ({ ...s, terms: e.target.checked }))} className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer" />
            <label htmlFor="biz-terms" className="text-xs font-extrabold text-gray-700 dark:text-gray-300 cursor-pointer">I agree to Terms &amp; Conditions and Partner Policies *</label>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button onClick={() => setStep(1)} className={backBtn}>← Back</button>
            <button onClick={submit} disabled={busy} className={greenBtn}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Briefcase className="w-4 h-4" />} Register Partner Account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- page */

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { signIn, showToast } = useApp();
  const roleParam = params.get('role') === 'business' ? 'business' : 'customer';
  const modeParam = params.get('mode') === 'register' ? 'register' : 'login';
  const [role, setRole] = useState(roleParam);
  const [mode, setMode] = useState(modeParam);

  // Header "Sign in" / "Sign up" links set ?mode=; follow them even when already on this page.
  useEffect(() => {
    setRole(roleParam);
    setMode(modeParam);
  }, [roleParam, modeParam]);

  const pickRole = (next) => {
    setRole(next);
    setMode('login');
  };

  const onDone = (session, message) => {
    signIn(session);
    showToast(message);
    navigate(session.user.role === 'business' ? '/partner' : '/');
  };

  const roleBtn = (on) => `flex-1 py-3 rounded-xl text-xs transition transform active:scale-95 ${on ? 'font-black bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-lg' : 'font-extrabold text-gray-500 hover:text-gray-900 dark:hover:text-white'}`;
  const toggleMode = () => setMode((m) => (m === 'login' ? 'register' : 'login'));

  return (
    <div className="min-h-screen py-24 sm:py-28 px-4 sm:px-6 flex items-center justify-center bg-gradient-to-tr from-brand-600 via-rose-500 to-accent-600 animate-gradient relative overflow-hidden">
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-3xl rounded-[2.5rem] shadow-[0_25px_60px_rgba(0,0,0,0.3)] overflow-hidden border border-white/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 relative z-10">
        <div className="space-y-4">
          <button onClick={() => navigate('/')} className="inline-flex items-center gap-2 text-xs font-extrabold text-gray-500 dark:text-gray-400 hover:text-brand-600 transition">
            <ArrowLeft className="w-4 h-4" /> Back to Explore
          </button>
          <div className="flex items-center bg-gray-100/80 dark:bg-slate-800/80 p-1.5 rounded-2xl backdrop-blur-md border border-gray-200/50 dark:border-slate-700/50 shadow-inner">
            <button type="button" onClick={() => pickRole('customer')} className={roleBtn(role === 'customer')}>Customer Portal</button>
            <button type="button" onClick={() => pickRole('business')} className={roleBtn(role === 'business')}>For Business</button>
          </div>
        </div>

        {role === 'customer' && mode === 'login' && <CustomerLogin onSwitch={toggleMode} onDone={onDone} />}
        {role === 'customer' && mode === 'register' && <CustomerRegister onSwitch={toggleMode} onDone={onDone} />}
        {role === 'business' && mode === 'login' && <BusinessLogin onSwitch={toggleMode} onDone={onDone} />}
        {role === 'business' && mode === 'register' && <BusinessRegister onSwitch={toggleMode} onDone={onDone} />}
      </div>
    </div>
  );
}
