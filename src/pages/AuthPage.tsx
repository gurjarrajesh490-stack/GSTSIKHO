import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, KeyRound, ShieldCheck, UserPlus, X } from 'lucide-react';
import { AppPage, UserRole } from '../types/gst';
import { useGST } from '../context/GSTContext';
import { INDIAN_STATES } from '../utils/gstEngine';

interface AuthPageProps {
  initialTab?: 'login' | 'trial';
  onNavigate: (page: AppPage) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialTab = 'trial', onNavigate }) => {
  const { state, registerTrialUser, loginUser } = useGST();
  const [tab, setTab] = useState<'login' | 'trial'>(initialTab);

  // Login form state
  const [loginId, setLoginId] = useState(state.user.email);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotTarget, setForgotTarget] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Trial signup state
  const [fullName, setFullName] = useState(state.user.isRegistered ? state.user.fullName : '');
  const [email, setEmail] = useState(state.user.isRegistered ? state.user.email : '');
  const [mobile, setMobile] = useState(state.user.isRegistered ? state.user.mobile : '');
  const [role, setRole] = useState<UserRole>(state.user.role);
  const [stateCode, setStateCode] = useState(state.user.stateCode || '08');
  const [businessName, setBusinessName] = useState('');
  const [trialError, setTrialError] = useState('');
  const [assignedGstin, setAssignedGstin] = useState<string | null>(
    state.user.isRegistered ? state.user.gstin : null
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginId.trim() || !loginPassword.trim()) {
      setLoginError('Please enter your registered Email/Mobile and Password.');
      return;
    }
    setLoginError('');
    loginUser(loginId.trim());
    onNavigate('portal');
  };

  const handleTrialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !mobile.trim()) {
      setTrialError('Please complete Full Name, Email, and Mobile Number to generate your dummy GSTIN.');
      return;
    }
    if (!/^\d{10}$/.test(mobile.trim())) {
      setTrialError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setTrialError('');
    const created = registerTrialUser({
      fullName,
      email,
      mobile,
      role,
      stateCode,
      businessName,
    });
    setAssignedGstin(created.gstin);
  };

  const handleCopyGstin = () => {
    if (!assignedGstin) return;
    navigator.clipboard?.writeText(assignedGstin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Informational Panel */}
        <div className="lg:col-span-5 rounded-xl border border-[#0F2D56] bg-gradient-to-br from-[#071A34] via-[#0B2344] to-[#0F2D56] p-7 text-white flex flex-col justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              Practice Workspace Setup
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold">
              Your Safe Dummy GSTIN Awaits
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              No real PAN, Aadhaar, or GSTN credentials are required. We assign a state-specific
              15-character dummy GSTIN so you can practice GSTR-1, GSTR-2B, GSTR-3B, PMT-06, and
              E-Way Bill workflows end to end.
            </p>

            <div className="mt-6 space-y-3 border-t border-slate-700/80 pt-5 text-sm text-slate-200">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                <span>Realistic 15-digit GSTIN format mapped to your state code</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                <span>Pre-loaded sample B2B & B2C outward and inward invoices</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                <span>Instant browser persistence with one-click full reset</span>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-slate-700 bg-slate-900/60 p-4 text-xs text-slate-300">
            Already created a practice profile? Use the Login tab or jump directly into the{' '}
            <button
              type="button"
              onClick={() => onNavigate('portal')}
              className="font-semibold text-blue-300 underline hover:text-white"
            >
              Simulated GST Portal
            </button>
            .
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7 card-elevated rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
            <button
              type="button"
              onClick={() => setTab('trial')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'trial'
                  ? 'bg-[#071A34] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Start Free Trial
            </button>
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'login'
                  ? 'bg-[#071A34] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <KeyRound className="h-4 w-4" />
              Learner Login
            </button>
          </div>

          {tab === 'trial' ? (
            <div className="mt-6">
              <form onSubmit={handleTrialSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit mobile"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    {mobile && !/^\d{10}$/.test(mobile) && (
                      <p className="mt-1 text-[11px] font-medium text-amber-700">
                        Enter a 10-digit Indian mobile number ({mobile.length}/10 digits).
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    {email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && (
                      <p className="mt-1 text-[11px] font-medium text-amber-700">
                        Please enter a valid email address (e.g. student@domain.in).
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Your Role *
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="Student">Student</option>
                      <option value="Accountant">Accountant</option>
                      <option value="Business Owner">Business Owner</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Practice State (for GSTIN & Intra-State Rule)
                    </label>
                    <select
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.code} - {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Simulated Business Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Apex Digital Solutions"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {trialError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {trialError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#1D4ED8] py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                >
                  Generate Dummy GSTIN & Activate Trial
                </button>
              </form>

              {assignedGstin && (
                <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
                  <p className="text-xs font-semibold text-emerald-800">
                    Trial Account Ready · Dummy GSTIN Assigned
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xl font-bold tracking-wide text-[#071A34] tabular-nums">
                        {assignedGstin}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {state.user.legalName} · State: {state.user.stateName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyGstin}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copied' : 'Copy GSTIN'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('portal')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#071A34] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2D56]"
                      >
                        Launch GST Simulator
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email or Mobile Number
                </label>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="aarav.sharma@gstpractice.in or 9829011223"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotTarget(loginId);
                      setForgotSent(false);
                      setShowForgotModal(true);
                    }}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter any password for simulation"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {loginError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {loginError}
                </p>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#1D4ED8] py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Sign In to Practice Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loginUser('demo@gstseekhlo.in');
                    onNavigate('portal');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Instant Demo Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Reset Practice Password
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {forgotSent ? (
              <div className="mt-4 space-y-4">
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
                  Simulated reset link dispatched to <strong>{forgotTarget || 'your email'}</strong>.
                  Since this is a local sandbox, you can enter any password to sign in.
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full rounded-lg bg-[#071A34] py-2.5 text-sm font-semibold text-white hover:bg-[#0F2D56]"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-slate-600">
                  Enter your registered email address or mobile number to receive a simulated reset link.
                </p>
                <input
                  type="text"
                  value={forgotTarget}
                  onChange={(e) => setForgotTarget(e.target.value)}
                  placeholder="Email or mobile number"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotSent(true)}
                    className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Send Reset Link
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
