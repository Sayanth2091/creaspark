import { createSignal, onMount } from 'solid-js';

type JsonPayload = {
  accessToken?: string;
  challengeId?: string;
  message?: string;
  developmentOnly?: { code?: string };
};

export default function AuthPanel() {
  let passwordIdentifierInput: HTMLInputElement | undefined;
  let passwordInput: HTMLInputElement | undefined;
  let otpIdentifierInput: HTMLInputElement | undefined;
  let codeInput: HTMLInputElement | undefined;
  const [passwordIdentifier, setPasswordIdentifier] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [otpIdentifier, setOtpIdentifier] = createSignal('');
  const [code, setCode] = createSignal('');
  const [challengeId, setChallengeId] = createSignal('');
  const [localCode, setLocalCode] = createSignal('');
  const [message, setMessage] = createSignal('');
  const [status, setStatus] = createSignal<'idle' | 'loading' | 'sent' | 'verified' | 'error'>('idle');
  const [hydrated, setHydrated] = createSignal(false);

  onMount(() => setHydrated(true));

  function saveSession() {
    window.location.href = '/portal';
  }

  async function requestOtp() {
    const identifier = otpIdentifier().trim() || otpIdentifierInput?.value.trim() || '';
    if (!identifier) {
      setStatus('error');
      setMessage('Enter the mobile number registered with the school.');
      return;
    }

    setStatus('loading');
    const response = await fetch('/api/auth/request-otp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        channel: 'sms',
        identifier
      })
    });

    const payload = (await response.json().catch(() => ({}))) as JsonPayload;
    if (!response.ok) {
      setStatus('error');
      setMessage(payload.message ?? 'We could not send the code. Check the number and try again.');
      return;
    }

    if (!payload.challengeId) {
      setStatus('error');
      setMessage('The server did not return a verification challenge. Try again.');
      return;
    }

    setChallengeId(payload.challengeId);
    setLocalCode(payload.developmentOnly?.code ?? '');
    setStatus('sent');
    setMessage('Verification code sent. Check your device and continue below.');
  }

  async function verifyOtp() {
    const otpCode = code().trim() || codeInput?.value.trim() || '';
    if (!challengeId() || !otpCode) {
      setStatus('error');
      setMessage('Enter the 6 digit code before continuing.');
      return;
    }

    setStatus('loading');
    const response = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        challengeId: challengeId(),
        channel: 'sms',
        identifier: otpIdentifier().trim() || otpIdentifierInput?.value.trim() || '',
        code: otpCode
      })
    });
    const payload = (await response.json().catch(() => ({}))) as JsonPayload;

    if (!response.ok) {
      setStatus('error');
      setMessage(payload.message ?? 'The code did not match. Try again.');
      return;
    }

    if (!payload.accessToken) {
      setStatus('error');
      setMessage('The server did not return a session. Try again.');
      return;
    }

    setStatus('verified');
    saveSession();
  }

  async function loginWithPassword() {
    const identifier = passwordIdentifier().trim() || passwordIdentifierInput?.value.trim() || '';
    const passwordValue = password() || passwordInput?.value || '';
    if (!identifier || !passwordValue) {
      setStatus('error');
      setMessage('Enter your registered email or mobile and password.');
      return;
    }

    setStatus('loading');
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier,
        password: passwordValue,
        type: identifier.includes('@') ? 'email' : 'mobile'
      })
    });
    const payload = (await response.json().catch(() => ({}))) as JsonPayload;

    if (!response.ok) {
      setStatus('error');
      setMessage(payload.message ?? 'We could not sign you in. Check the details and try again.');
      return;
    }

    if (!payload.accessToken) {
      setStatus('error');
      setMessage('The server did not return a session. Try again.');
      return;
    }

    saveSession();
  }

  return (
    <section class="spark-card w-full max-w-xl rounded-[8px] p-5 sm:p-7">
      <p class="inline-flex items-center rounded-full border border-[#c8ddfa] bg-[#eaf4ff] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#1056d9]">
        Secure sign in
      </p>
      <h2 class="mt-5 text-3xl font-semibold tracking-tight text-[#071844] sm:text-4xl text-wrap-balance">Access your school portal</h2>
      <p class="mt-3 text-sm leading-6 text-[#52617d] text-wrap-pretty">Use the method your school assigned. Password is for staff accounts. OTP is for parents and guardians.</p>

      <form class="mt-7 space-y-6" onSubmit={(event) => event.preventDefault()}>
        <div class="rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-4 sm:p-5">
          <h3 class="text-base font-semibold text-[#071844]">Sign in with password</h3>
          <p class="mt-1 text-sm text-[#52617d]">Best for staff and administrators.</p>
          <div class="mt-4 space-y-4">
            <div>
              <label for="password-identifier" class="text-sm font-semibold text-[#071844]">Email address or mobile</label>
              <input
                id="password-identifier"
                ref={passwordIdentifierInput}
                value={passwordIdentifier()}
                onInput={(event) => setPasswordIdentifier(event.currentTarget.value)}
                type="text"
                autocomplete="username"
                placeholder="name@school.example or +91..."
                class="spark-focus spark-input mt-2"
              />
            </div>
            <div>
              <label for="login-password" class="text-sm font-semibold text-[#071844]">Password</label>
              <input
                id="login-password"
                ref={passwordInput}
                value={password()}
                onInput={(event) => setPassword(event.currentTarget.value)}
                type="password"
                autocomplete="current-password"
                placeholder="Enter your password"
                class="spark-focus spark-input mt-2"
              />
            </div>
            <button
              type="button"
              onClick={loginWithPassword}
              class="spark-focus spark-motion spark-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
              disabled={status() === 'loading' || !hydrated()}
            >
              {status() === 'loading' ? 'Checking account' : 'Continue securely'}
            </button>
          </div>
        </div>

        <div class="rounded-[8px] border border-[#d9e4f2] bg-[#f3f8ff] p-4 sm:p-5">
          <h3 class="text-base font-semibold text-[#071844]">Sign in with mobile code</h3>
          <p class="mt-1 text-sm text-[#52617d]">Best for parents and guardians.</p>
          <div class="mt-4 space-y-4">
            <div>
              <label for="otp-mobile" class="text-sm font-semibold text-[#071844]">Mobile number</label>
              <input
                id="otp-mobile"
                ref={otpIdentifierInput}
                value={otpIdentifier()}
                onInput={(event) => setOtpIdentifier(event.currentTarget.value)}
                type="tel"
                placeholder="+91..."
                class="spark-focus spark-input mt-2"
              />
            </div>
            <button
              type="button"
              onClick={requestOtp}
              class="spark-focus spark-motion spark-btn-secondary w-full disabled:cursor-not-allowed disabled:opacity-60"
              disabled={status() === 'loading' || !hydrated()}
            >
              {status() === 'loading' ? 'Sending verification' : 'Send verification code'}
            </button>
          </div>
        </div>

        {status() === 'sent' && (
          <div class="space-y-3 rounded-[8px] border border-[#b8eee9] bg-[#e8fbf9] p-4">
            <p class="text-sm font-medium text-[#07856f]">{message()}</p>
            {localCode() && <p class="font-mono text-2xl font-semibold tabular-nums text-[#05645a]">{localCode()}</p>}
            <label class="block">
              <span class="text-sm font-semibold text-[#05645a]">Verification code</span>
              <input
                ref={codeInput}
                value={code()}
                onInput={(event) => setCode(event.currentTarget.value)}
                inputMode="numeric"
                maxlength="6"
                class="spark-focus spark-input mt-2 border-[#b8eee9]"
              />
            </label>
            <button type="button" onClick={verifyOtp} class="spark-focus spark-motion w-full rounded-full bg-[#07856f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#05645a]">
              Verify and open portal
            </button>
          </div>
        )}

        {status() === 'error' && (
          <p class="rounded-[8px] border border-[#f3b7cb] bg-[#fff0f5] px-4 py-3 text-sm font-medium text-[#b4234a]">
            {message() || 'Could not complete sign in. Check the details and try again.'}
          </p>
        )}
      </form>
      <div class="mt-6 rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-4 text-sm leading-6 text-[#52617d]">
        <p class="font-semibold text-[#071844]">Access control</p>
        <p class="mt-1">Sessions are role-scoped, tenant-scoped, and rate-limited. If a code fails, resend from the same form without changing your account.</p>
      </div>
    </section>
  );
}
