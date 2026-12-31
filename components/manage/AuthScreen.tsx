'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { AuthStatus } from '@/lib/manage-auth-types';
import {
  DANGER_BUTTON,
  INPUT_CLASS,
  LABEL_CLASS,
  Notice,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '@/components/manage/ui';

type Screen =
  | 'loading'
  | 'storage'
  | 'setup'
  | 'login'
  | 'recovery'
  | 'recovery-restricted'
  | 'reset-confirm'
  | 'reset-enroll'
  | 'recovery-code';

interface Challenge {
  qrDataUrl: string;
  manualSecret: string;
  accountLabel: string;
}

async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || `Request failed (${response.status}). Please try again.`;
  } catch {
    return `Request failed (${response.status}). Please try again.`;
  }
}

function initialScreenFromStatus(status?: AuthStatus): Screen {
  if (!status) return 'loading';
  if (!status.storageReady) return 'storage';
  if (!status.configured) return 'setup';
  if (status.recoverySession) return 'recovery-restricted';
  return 'login';
}

export function AuthScreen({ initialStatus }: { initialStatus?: AuthStatus }) {
  const [screen, setScreen] = useState<Screen>(() => initialScreenFromStatus(initialStatus));
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [resetConfirmation, setResetConfirmation] = useState(false);
  const [resetConfirmationText, setResetConfirmationText] = useState('');
  const [oneTimeRecoveryCode, setOneTimeRecoveryCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<'secret' | 'recovery' | null>(null);

  const post = useCallback(
    async (url: string, body: Record<string, unknown> = {}, token?: string | null) => {
      const activeToken = token === undefined ? csrfToken : token;
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(activeToken ? { 'X-Manage-CSRF': activeToken } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        throw new Error(await readApiError(response));
      }
      return (await response.json()) as Record<string, unknown>;
    },
    [csrfToken],
  );

  const loadStatus = useCallback(async (): Promise<AuthStatus | null> => {
    const response = await fetch('/api/manage/auth/status', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!response.ok) return null;
    const status = (await response.json()) as AuthStatus;
    setCsrfToken(status.csrfToken);
    return status;
  }, []);

  const startChallenge = useCallback(
    async (kind: 'setup' | 'reset', token?: string | null) => {
      setBusy(true);
      setError(null);
      try {
        const data = await post(`/api/manage/auth/${kind}/start`, {}, token);
        setChallenge({
          qrDataUrl: String(data.qrDataUrl ?? ''),
          manualSecret: String(data.manualSecret ?? ''),
          accountLabel: String(data.accountLabel ?? 'K Peluola Art Management'),
        });
        setCode('');
        setScreen(kind === 'setup' ? 'setup' : 'reset-enroll');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to start authenticator setup.');
      } finally {
        setBusy(false);
      }
    },
    [post],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await loadStatus();
        if (cancelled || !status) {
          if (!cancelled) setScreen('storage');
          return;
        }
        if (!status.storageReady) {
          setScreen('storage');
          return;
        }
        if (status.authenticated) {
          window.location.replace('/manage');
          return;
        }
        if (!status.configured) {
          setScreen('setup');
          await startChallenge('setup', status.csrfToken);
          return;
        }
        if (status.recoverySession) {
          setScreen('recovery-restricted');
          return;
        }
        setScreen('login');
        if (status.sessionExpired) {
          setNotice('Your session expired. Please verify with Google Authenticator.');
        }
      } catch {
        if (!cancelled) setScreen('storage');
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run once on mount; startChallenge uses the CSRF token from loadStatus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verifyEnrollment = async (event: React.FormEvent, kind: 'setup' | 'reset') => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the six-digit code from Google Authenticator.');
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    try {
      const data = await post(`/api/manage/auth/${kind}/verify`, { code: code.trim() });
      setOneTimeRecoveryCode(String(data.recoveryCode ?? ''));
      setCode('');
      setChallenge(null);
      setScreen('recovery-code');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to verify the code.';
      setError(message);
      if (message.includes('expired')) {
        await loadStatus();
        setChallenge(null);
      }
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const submitLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the six-digit code from Google Authenticator.');
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    try {
      await post('/api/manage/auth/login', { code: code.trim() });
      setNotice('Authentication successful. Opening the management workspace…');
      window.location.replace('/manage');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify the code.');
      setCode('');
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const submitRecovery = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (!recoveryInput.trim()) {
      setError('Enter your one-time recovery code.');
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    try {
      await post('/api/manage/auth/recovery', { recoveryCode: recoveryInput.trim() });
      setRecoveryInput('');
      setNotice('Recovery code accepted. Your authenticator has not been changed.');
      setScreen('recovery-restricted');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery code is incorrect or already used.');
      setRecoveryInput('');
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const endRecovery = async () => {
    setBusy(true);
    setError(null);
    try {
      await post('/api/manage/auth/logout');
      setResetConfirmation(false);
      setResetConfirmationText('');
      setNotice('Recovery session ended. Your authenticator configuration was not changed.');
      setScreen('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to end the recovery session.');
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (text: string, which: 'secret' | 'recovery') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
    } catch {
      setError('Copy is unavailable in this browser. Select and copy the text manually.');
    }
  };

  const renderEnrollment = (mode: 'setup' | 'reset') => (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className={LABEL_CLASS}>Step 1 · Scan with Google Authenticator</p>
        <div className="flex flex-col sm:flex-row items-start gap-6 border border-[#2A2A28] bg-[#141413] p-5">
          <div className="p-3 bg-white shrink-0">
            {challenge?.qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={challenge.qrDataUrl}
                alt="Google Authenticator QR code"
                className="w-[220px] h-[220px]"
              />
            ) : (
              <div className="w-[220px] h-[220px] flex items-center justify-center text-[#0F0F0E]">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            )}
          </div>
          <div className="space-y-3 text-xs text-[#9A9A95] leading-relaxed">
            <p className="text-[#F5F5F3] uppercase tracking-wide text-sm font-light">
              {challenge?.accountLabel ?? 'K Peluola Art Management'}
            </p>
            <p>
              Open Google Authenticator on your phone, tap <strong>+</strong>, then scan this QR
              code. The entry will be labelled <strong>K Peluola Art Management</strong>.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => startChallenge(mode)}
              className={SECONDARY_BUTTON}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Generate Fresh QR Code
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <p className={LABEL_CLASS}>Step 2 · Manual secret entry (if QR scanning is unavailable)</p>
        <div className="border border-[#2A2A28] bg-[#0F0F0E] p-4 flex flex-wrap items-center justify-between gap-4">
          <code className="text-sm tracking-[0.14em] text-[#F5F5F3] break-all select-all">
            {challenge?.manualSecret ?? 'Generating…'}
          </code>
          <button
            type="button"
            disabled={!challenge}
            onClick={() => challenge && copyText(challenge.manualSecret.replace(/\s/g, ''), 'secret')}
            className={SECONDARY_BUTTON}
          >
            {copied === 'secret' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied === 'secret' ? 'Copied' : 'Copy Secret'}
          </button>
        </div>
        <p className="text-[11px] text-[#7A7A76]">
          In Google Authenticator, choose &ldquo;Enter a setup key&rdquo; and paste this secret.
          Keep it private — anyone with this secret can generate your codes.
        </p>
      </div>

      <form onSubmit={(event) => verifyEnrollment(event, mode)} className="space-y-5 border-t border-[#2A2A28] pt-7">
        <div className="max-w-xs space-y-2">
          <label htmlFor="totp-enrollment-code" className={LABEL_CLASS}>
            Step 3 · Six-Digit Verification Code *
          </label>
          <input
            id="totp-enrollment-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className={`${INPUT_CLASS} text-center text-xl tracking-[0.45em] font-mono`}
            placeholder="000000"
          />
          <p className="text-[11px] text-[#7A7A76]">
            Authentication is activated only after this code is verified.
          </p>
        </div>
        {mode === 'reset' && (
          <button
            type="button"
            onClick={endRecovery}
            disabled={busy}
            className={SECONDARY_BUTTON}
          >
            <LogOut className="w-3.5 h-3.5" />
            Cancel Reset and End Recovery Session
          </button>
        )}
        <div>
          <button type="submit" disabled={busy || !challenge} className={PRIMARY_BUTTON}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            {mode === 'setup' ? 'Verify & Activate Authenticator' : 'Verify & Activate New Authenticator'}
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#0F0F0E] text-[#F5F5F3] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-xl space-y-8">
        <div className="text-center space-y-3 border-b border-[#2A2A28] pb-8">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#8E8E8A]">
            K Peluola Art · Private Studio Workspace
          </p>
          <h1 className="text-3xl md:text-4xl font-light uppercase tracking-[-0.02em]">
            {screen === 'setup'
              ? 'Authenticator Setup'
              : screen === 'reset-enroll'
                ? 'New Authenticator Setup'
                : screen === 'recovery-code'
                  ? 'Save Your Recovery Code'
                  : screen === 'storage' || screen === 'loading'
                    ? 'Management Access'
                    : 'Administrator Access'}
          </h1>
          <p className="text-xs text-[#8E8E8A] uppercase tracking-[0.14em]">
            Google Authenticator · Single Administrator
          </p>
        </div>

        {error && <Notice tone="error">{error}</Notice>}
        {notice && <Notice tone="success">{notice}</Notice>}

        {screen === 'loading' && (
          <div className="flex items-center justify-center gap-3 py-10 text-xs uppercase tracking-[0.14em] text-[#8E8E8A]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking authentication status…
          </div>
        )}

        {screen === 'storage' && (
          <div className="space-y-5 border border-[#2A2A28] bg-[#141413] p-6 md:p-8">
            <Notice tone="warning">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Secure authentication storage is not configured. Access is blocked until it is
                  set up — this workspace does not fall back to unprotected mode.
                </span>
              </div>
            </Notice>
            <div className="space-y-3 text-xs text-[#9A9A95] leading-relaxed">
              <p>In Vercel project settings, add:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <code className="text-[#F5F5F3]">MANAGE_ENCRYPTION_KEY</code> — 32 random bytes
                  (64 hex characters).
                </li>
                <li>
                  A dedicated <strong>Private</strong> Vercel Blob store, connected via{' '}
                  <code className="text-[#F5F5F3]">MANAGE_AUTH_BLOB_TOKEN</code> (or{' '}
                  <code className="text-[#F5F5F3]">MANAGE_AUTH_BLOB_STORE_ID</code> with{' '}
                  <code className="text-[#F5F5F3]">VERCEL_OIDC_TOKEN</code>).
                </li>
              </ul>
              <p>Then redeploy the project and refresh this page to begin authenticator setup.</p>
            </div>
            <button type="button" onClick={() => window.location.reload()} className={SECONDARY_BUTTON}>
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {(screen === 'setup' || screen === 'reset-enroll') && renderEnrollment(
          screen === 'setup' ? 'setup' : 'reset',
        )}

        {screen === 'login' && (
          <div className="border border-[#2A2A28] bg-[#141413] p-6 md:p-8 space-y-7">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#F5F5F3]">
                <Smartphone className="w-4 h-4" />
                <h2 className="text-sm uppercase tracking-[0.14em]">Verify with Google Authenticator</h2>
              </div>
              <p className="text-xs text-[#9A9A95] leading-relaxed">
                Open Google Authenticator and enter the current six-digit code for{' '}
                <strong className="text-[#F5F5F3]">K Peluola Art Management</strong>. Codes rotate
                automatically with the authenticator time window.
              </p>
            </div>

            <form onSubmit={submitLogin} className="space-y-5">
              <div className="max-w-xs space-y-2">
                <label htmlFor="totp-login-code" className={LABEL_CLASS}>
                  Six-Digit Code *
                </label>
                <input
                  id="totp-login-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`${INPUT_CLASS} text-center text-xl tracking-[0.45em] font-mono`}
                  placeholder="000000"
                />
              </div>
              <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                Verify &amp; Enter Workspace
              </button>
            </form>

            <div className="border-t border-[#2A2A28] pt-6">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setScreen('recovery');
                }}
                className="text-xs text-[#B8B8B3] underline underline-offset-4 hover:text-[#F5F5F3] transition-colors"
              >
                Lost access to Google Authenticator? Use recovery code.
              </button>
            </div>
          </div>
        )}

        {screen === 'recovery' && (
          <div className="border border-[#2A2A28] bg-[#141413] p-6 md:p-8 space-y-7">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#F5F5F3]">
                <KeyRound className="w-4 h-4" />
                <h2 className="text-sm uppercase tracking-[0.14em]">One-Time Recovery Code</h2>
              </div>
              <p className="text-xs text-[#9A9A95] leading-relaxed">
                Enter the long recovery code you saved during setup. It works once and opens a
                restricted recovery screen — it does not automatically replace your authenticator.
              </p>
            </div>

            <form onSubmit={submitRecovery} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="recovery-code-input" className={LABEL_CLASS}>
                  Recovery Code *
                </label>
                <input
                  id="recovery-code-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  autoFocus
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
                  className={`${INPUT_CLASS} font-mono tracking-[0.1em]`}
                  placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                  Verify Recovery Code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setScreen('login');
                  }}
                  className={SECONDARY_BUTTON}
                >
                  Back to Authenticator Login
                </button>
              </div>
            </form>
          </div>
        )}

        {screen === 'recovery-restricted' && (
          <div className="border border-[#78551B] bg-[#141413] p-6 md:p-8 space-y-7">
            <Notice tone="warning">
              Restricted recovery session. You do not have access to the management workspace yet.
              Your existing Google Authenticator is still active until you deliberately reset it.
            </Notice>

            <div className="space-y-3">
              <h2 className="text-sm uppercase tracking-[0.14em] text-[#F5F5F3]">
                Reset Google Authenticator and set up a new authenticator
              </h2>
              <p className="text-xs text-[#9A9A95] leading-relaxed">
                This permanently invalidates your current TOTP secret and the used recovery code,
                then walks you through enrolling a new authenticator and generating a fresh
                one-time recovery code.
              </p>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setResetConfirmation(false);
                  setResetConfirmationText('');
                  setScreen('reset-confirm');
                }}
                className={DANGER_BUTTON}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Google Authenticator and set up a new authenticator
              </button>
            </div>

            <div className="border-t border-[#2A2A28] pt-6 space-y-3">
              <p className="text-xs text-[#9A9A95]">
                If you still have access to Google Authenticator, end this recovery session without
                changing anything.
              </p>
              <button type="button" disabled={busy} onClick={endRecovery} className={SECONDARY_BUTTON}>
                <LogOut className="w-3.5 h-3.5" />
                End Recovery Session (Keep Current Authenticator)
              </button>
            </div>
          </div>
        )}

        {screen === 'reset-confirm' && (
          <div className="border border-[#7F1D1D] bg-[#141413] p-6 md:p-8 space-y-7">
            <Notice tone="error">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Confirming will permanently invalidate your old Google Authenticator secret and
                  your old recovery code. The old authenticator will no longer grant access.
                </span>
              </div>
            </Notice>

            <div className="space-y-4">
              <label className="flex items-start gap-3 text-xs text-[#B8B8B3] cursor-pointer leading-relaxed">
                <input
                  type="checkbox"
                  checked={resetConfirmation}
                  onChange={(e) => setResetConfirmation(e.target.checked)}
                  className="accent-[#F5F5F3] mt-0.5"
                />
                I understand that this disables my current authenticator and invalidates the
                previous recovery code permanently.
              </label>
              <div className="space-y-2">
                <label htmlFor="reset-confirm-text" className={LABEL_CLASS}>
                  Type RESET to confirm
                </label>
                <input
                  id="reset-confirm-text"
                  value={resetConfirmationText}
                  onChange={(e) => setResetConfirmationText(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="RESET"
                  autoComplete="off"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={busy || !resetConfirmation || resetConfirmationText.trim() !== 'RESET'}
                  onClick={() => startChallenge('reset')}
                  className={DANGER_BUTTON}
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Confirm Reset &amp; Generate New QR Code
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('recovery-restricted')}
                  className={SECONDARY_BUTTON}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === 'recovery-code' && (
          <div className="border border-[#2F5D3A] bg-[#141413] p-6 md:p-8 space-y-7">
            <Notice tone="success">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Authenticator active. Your previous authenticator and recovery code (if any) are
                  permanently invalidated.
                </span>
              </div>
            </Notice>

            <div className="space-y-3">
              <p className={LABEL_CLASS}>One-Time Recovery Code · Shown Once</p>
              <div className="border border-[#383835] bg-[#0F0F0E] p-5 flex flex-wrap items-center justify-between gap-4">
                <code className="text-base md:text-lg font-mono tracking-[0.1em] text-[#F5F5F3] break-all select-all">
                  {oneTimeRecoveryCode}
                </code>
                <button
                  type="button"
                  onClick={() => oneTimeRecoveryCode && copyText(oneTimeRecoveryCode, 'recovery')}
                  className={SECONDARY_BUTTON}
                >
                  {copied === 'recovery' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied === 'recovery' ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <p className="text-xs text-[#FDE68A] leading-relaxed">
                Save this recovery code somewhere secure now. It is displayed only once, is never
                stored in plain text on the server, and cannot be shown again after you leave this
                screen. If you lose Google Authenticator, this code is your only way back in.
              </p>
            </div>

            <button
              type="button"
              onClick={() => window.location.replace('/manage')}
              className={PRIMARY_BUTTON}
            >
              I Have Saved It · Continue to Management Workspace
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
