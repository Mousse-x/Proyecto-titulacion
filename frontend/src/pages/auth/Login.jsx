import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { EyeIcon, EyeOffIcon } from '../../components/common/ActionIcons';

const ROLE_REDIRECTS = { 1: '/admin/dashboard', 2: '/university/dashboard', 3: '/university/dashboard', 4: '/auditor/dashboard' };

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

/** Oculta parte del correo: usuario@dominio.edu.ec -> u•••••@dominio.edu.ec */
function maskEmail(email = '') {
  const [user, domain] = email.split('@');
  if (!domain) return email;
  return `${user.slice(0, 1)}•••••@${domain}`;
}

/** Seis casillas de un dígito. Acepta pegar el código completo y moverse con flechas/borrar. */
function OtpBoxes({ value, onChange, disabled, invalid }) {
  const refs = useRef([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] || '');

  useEffect(() => { refs.current[0]?.focus(); }, []);

  const focusAt = (i) => refs.current[Math.max(0, Math.min(OTP_LENGTH - 1, i))]?.focus();

  const fillFrom = (start, text) => {
    const clean = text.replace(/\D/g, '');
    if (!clean) return;
    const next = digits.slice();
    let i = start;
    for (const ch of clean) {
      if (i >= OTP_LENGTH) break;
      next[i++] = ch;
    }
    onChange(next.join(''));
    focusAt(i);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = digits.slice();
      if (next[i]) {
        next[i] = '';
      } else if (i > 0) {
        next[i - 1] = '';
        focusAt(i - 1);
      }
      onChange(next.join(''));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault(); focusAt(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault(); focusAt(i + 1);
    }
  };

  return (
    <div className="otp-boxes" role="group" aria-label="Código de verificación de 6 dígitos">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={OTP_LENGTH}
          className={`otp-box${d ? ' is-filled' : ''}${invalid ? ' is-invalid' : ''}`}
          value={d}
          disabled={disabled}
          aria-label={`Dígito ${i + 1} de ${OTP_LENGTH}`}
          onFocus={e => e.target.select()}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={e => { e.preventDefault(); fillFrom(i, e.clipboardData.getData('text')); }}
          onChange={e => fillFrom(i, e.target.value.slice(-OTP_LENGTH))}
        />
      ))}
    </div>
  );
}

export default function Login() {
  const { login, verify2fa, loading, error, errorData } = useAuth();
  const navigate = useNavigate();

  // Tab: 'home' | 'login' | 'register' | 'forgot'
  const [tab, setTab] = useState('home');

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [tempEmail, setTempEmail] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [resendNotice, setResendNotice] = useState(false);

  // Cuenta regresiva para poder reenviar el código
  useEffect(() => {
    if (!showOtp || resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [showOtp, resendIn]);

  // Register form
  const [regForm, setRegForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirmPass, setShowRegConfirmPass] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState(null);
  const [regSuccess, setRegSuccess] = useState(false);

  // Forgot password form
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState(null);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotDevLink, setForgotDevLink] = useState(null);  // solo en desarrollo

  // ── Login ──────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    const res = await login(form.email, form.password);
    if (res?.requires_2fa) {
      setShowOtp(true);
      setTempEmail(res.email);
      setOtpCode('');
      setResendIn(RESEND_COOLDOWN);
      setResendNotice(false);
    } else if (res === true) {
      const saved = JSON.parse(sessionStorage.getItem('auth_user') || 'null');
      navigate(ROLE_REDIRECTS[saved?.role_id] || '/login');
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || loading) return;
    setResendNotice(false);
    const res = await login(form.email, form.password);
    if (res?.requires_2fa) {
      setOtpCode('');
      setResendIn(RESEND_COOLDOWN);
      setResendNotice(true);
    }
  };

  const handleOtp = async (e) => {
    e.preventDefault();
    if (otpCode.length !== OTP_LENGTH) return;
    const ok = await verify2fa(tempEmail, otpCode);
    if (ok) {
      const saved = JSON.parse(sessionStorage.getItem('auth_user') || 'null');
      navigate(ROLE_REDIRECTS[saved?.role_id] || '/login');
    }
  };

  // ── Register ───────────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError(null);

    if (!regForm.fullName.trim() || !regForm.email.trim() || !regForm.password) {
      setRegError('Todos los campos son obligatorios.');
      return;
    }

    // ── Validaciones de seguridad (HT-08) ────────────────────────
    const nameClean = regForm.fullName.trim();
    if (nameClean.length > 150) {
      setRegError('El nombre no debe exceder 150 caracteres.');
      return;
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s\-'.]+$/.test(nameClean)) {
      setRegError('El nombre solo puede contener letras, espacios, guiones y apóstrofos.');
      return;
    }
    if (regForm.email.trim().length > 254) {
      setRegError('El correo electrónico es demasiado largo (máx. 254 caracteres).');
      return;
    }
    if (regForm.password.length > 128) {
      setRegError('La contraseña no debe exceder 128 caracteres.');
      return;
    }

    // Validación de formato de correo electrónico
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(regForm.email.trim())) {
      setRegError('Ingresa un correo electrónico válido (ej. usuario@dominio.com).');
      return;
    }

    if (regForm.password !== regForm.confirm) {
      setRegError('Las contraseñas no coinciden.');
      return;
    }
    const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>\-_=+[\]]).{8,}$/;
    if (!pwdRegex.test(regForm.password)) {
      setRegError('La contraseña no cumple con los requisitos mínimos de seguridad.');
      return;
    }

    setRegLoading(true);
    try {
      await api.auth.register({
        fullName: regForm.fullName.trim(),
        email: regForm.email.trim().toLowerCase(),
        password: regForm.password,
      });
      setRegSuccess(regForm.email.trim().toLowerCase());
      setRegForm({ fullName: '', email: '', password: '', confirm: '' });
    } catch (err) {
      setRegError(err.response?.data?.error || 'Error al registrar. Intente de nuevo.');
    } finally {
      setRegLoading(false);
    }
  };

  // ── Forgot password ────────────────────────────────────────────
  const handleForgot = async (e) => {
    e.preventDefault();
    setForgotError(null);

    const emailTrimmed = forgotEmail.trim().toLowerCase();
    if (!emailTrimmed) {
      setForgotError('Ingresa tu correo electrónico.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await api.passwordReset.request(emailTrimmed);
      setForgotSent(true);
      // En desarrollo el backend devuelve el link directo
      if (res.data?.dev_reset_link) {
        setForgotDevLink(res.data.dev_reset_link);
      }
    } catch (err) {
      setForgotError(err.response?.data?.error || 'No se pudo enviar el correo. Intente de nuevo.');
    } finally {
      setForgotLoading(false);
    }
  };

  const switchTab = (newTab) => {
    setTab(newTab);
    setForgotError(null);
    setForgotSent(false);
    setForgotEmail('');
    setForgotDevLink(null);
    setRegError(null);
    setRegSuccess(false);
    setShowOtp(false);
    setOtpCode('');
  };

  const isLen = /.{8,}/.test(regForm.password);
  const isUpper = /[A-Z]/.test(regForm.password);
  const isLower = /[a-z]/.test(regForm.password);
  const isNum = /\d/.test(regForm.password);
  const isSpecial = /[!@#$%^&*(),.?":{}|<>\-_=+[\]]/.test(regForm.password);

  return (
    <div className="login-page">
      {/* Animated background */}
      <div className="login-bg" />

      {/* Left — hero section */}
      <div className="login-left">
        <div style={{ marginBottom: 48 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div className="login-brand-icon">🏛️</div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>ESPOCH · TESIS</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text)' }}>SisTransp</div>
            </div>
          </div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1, marginBottom: 16, background: 'linear-gradient(135deg,#F1F5F9,#94A3B8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Transparencia<br />Institucional
          </h1>
          <p style={{ fontSize: '1.0625rem', color: 'var(--text-muted)', lineHeight: 1.7, maxWidth: 420 }}>
            Plataforma de evaluación del índice de transparencia en universidades públicas ecuatorianas, basada en la LOTAIP y en criterios internacionales que se integran en el Índice de Transparencia Institucional (ITI).
          </p>
        </div>

        {/* Feature pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {['📊 Indicadores LOTAIP', '⚖️ Ponderación Multicriteria', '🏆 Rankings Nacionales', '📁 Carga Documental', '🔍 Auditoría en línea', '📈 Índice integrado ITI'].map(f => (
            <span key={f} className="tag" style={{ fontSize: '0.8125rem' }}>{f}</span>
          ))}
        </div>

        <div style={{ marginTop: 48, fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
          Escuela Superior Politécnica de Chimborazo · Facultad de Informática y Electrónica
        </div>
      </div>

      {/* Right — card with tabs */}
      <div className="login-right">
        <div className="login-card">
          {/* Brand */}
          <div className="login-brand">
            <div className="login-brand-icon">🏛️</div>
            <div className="login-brand-text">
              <h2>SisTransp</h2>
              <span>Sistema de Transparencia ESPOCH</span>
            </div>
          </div>

          {/* Tabs — solo login y register, forgot es un panel oculto */}
          {tab !== 'forgot' && tab !== 'home' && !(tab === 'login' && showOtp) && (
            <div style={{
              display: 'flex', gap: 4,
              background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius)',
              padding: 4,
              marginBottom: 24,
            }}>
              {[
                { id: 'login', label: 'Iniciar sesion' },
                { id: 'register', label: 'Registrarse' },
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  style={{
                    flex: 1, padding: '9px 0', border: 'none', borderRadius: 'calc(var(--radius) - 2px)',
                    fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: tab === t.id ? 'var(--bg-card)' : 'transparent',
                    color: tab === t.id ? 'var(--text)' : 'var(--text-subtle)',
                    boxShadow: tab === t.id ? '0 1px 4px rgba(0,0,0,0.2)' : 'none',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* ── LOGIN PANEL ── */}
          <div
            key={`${tab}-${showOtp ? 'otp' : 'form'}-${regSuccess ? 'registered' : 'registering'}-${forgotSent ? 'sent' : 'request'}`}
            className={`login-panel-motion login-panel-motion-${tab}`}
          >
          {tab === 'home' && (
            <div className="login-home">
              <h2 className="login-title">Sistema de Transparencia Institucional</h2>
              <p className="login-subtitle">
                Consulta, registra y evalúa información pública con la LOTAIP y criterios internacionales integrados en el ITI.
              </p>
              <div className="login-home-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={() => switchTab('login')}>
                  Iniciar sesion
                </button>
                <button type="button" className="btn btn-secondary btn-lg" onClick={() => switchTab('register')}>
                  Registrarse
                </button>
              </div>
              <div className="login-home-footer">
                Correo institucional de la Escuela Superior Politecnica de Chimborazo - DTIC
              </div>
            </div>
          )}

          {tab === 'login' && (
            <>
              {errorData?.error === 'ACCOUNT_LOCKED' ? (
                /* ── Panel cuenta bloqueada ── */
                <div style={{ textAlign: 'center', padding: '8px 0' }}>
                  <div style={{ fontSize: '3rem', marginBottom: 12 }}>🔒</div>
                  <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#f87171', marginBottom: 8 }}>
                    Cuenta bloqueada
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: 24, lineHeight: 1.6 }}>
                    Has superado el número máximo de intentos permitidos.
                    Tu cuenta ha sido bloqueada por seguridad.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <button
                      className="btn btn-primary btn-lg"
                      style={{ width: '100%' }}
                      onClick={() => switchTab('forgot')}
                    >
                      🔑 Restablecer mi contraseña
                    </button>
                    <a
                      href={`mailto:${errorData.support_email}`}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        padding: '11px 20px', borderRadius: 'var(--radius)',
                        border: '1px solid var(--border)', background: 'var(--bg-tertiary)',
                        color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 500,
                        textDecoration: 'none', transition: 'all 0.2s',
                      }}
                    >
                      ✉️ Contactar soporte: {errorData.support_email}
                    </a>
                  </div>
                </div>
              ) : showOtp ? (
                /* ── Formulario de OTP ── */
                <div className="otp-panel">
                  <div className="otp-icon" aria-hidden="true">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <rect x="9" y="10.5" width="6" height="5" rx="1" />
                      <path d="M10.5 10.5V9a1.5 1.5 0 0 1 3 0v1.5" />
                    </svg>
                  </div>
                  <h2 className="otp-title">Verificación de 2 pasos</h2>
                  <p className="otp-text">
                    Enviamos un código de 6 dígitos a <strong>{maskEmail(tempEmail)}</strong>. Ingrésalo para continuar.
                  </p>

                  <form onSubmit={handleOtp} autoComplete="off" style={{ width: '100%' }}>
                    <OtpBoxes
                      value={otpCode}
                      onChange={v => setOtpCode(v)}
                      disabled={loading}
                      invalid={!!error}
                    />

                    {error && (
                      <div className="alert alert-danger" style={{ borderRadius: 'var(--radius)', marginTop: 14, textAlign: 'left' }}>
                        ⚠️ {error}
                      </div>
                    )}
                    {resendNotice && !error && (
                      <div className="alert alert-success" style={{ borderRadius: 'var(--radius)', marginTop: 14, textAlign: 'left' }}>
                        Te enviamos un nuevo código. El anterior ya no es válido.
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={loading || otpCode.length !== OTP_LENGTH}
                      style={{ width: '100%', marginTop: 20 }}
                    >
                      {loading ? <><span className="spinner" style={{ width: 18, height: 18 }} /> Verificando...</> : 'Verificar y entrar'}
                    </button>
                  </form>

                  <div className="otp-actions">
                    <button type="button" className="otp-link" onClick={() => { setShowOtp(false); setOtpCode(''); setResendNotice(false); }}>
                      ← Volver al inicio de sesión
                    </button>
                    <button
                      type="button"
                      className="otp-link otp-link-strong"
                      onClick={handleResend}
                      disabled={resendIn > 0 || loading}
                    >
                      {resendIn > 0
                        ? `Reenviar código (${Math.floor(resendIn / 60)}:${String(resendIn % 60).padStart(2, '0')})`
                        : 'Reenviar código'}
                    </button>
                  </div>

                  <p className="otp-footnote">
                    El código vence en 5 minutos y puede tardar unos minutos en llegar; revisa también tu carpeta de spam.
                    No compartas este código con nadie.
                  </p>
                </div>
              ) : (
                /* ── Formulario de login ── */
                <>
                  <h2 className="login-title">Bienvenido de vuelta</h2>
                  <p className="login-subtitle">Ingresa tus credenciales para acceder al sistema</p>

                  <form className="login-form" onSubmit={handleLogin} autoComplete="on">
                    <div className="form-group">
                      <label className="form-label" htmlFor="login-email">Correo institucional</label>
                      <input
                        id="login-email"
                        type="email"
                        className="form-input"
                        placeholder="usuario@institucion.edu.ec"
                        value={form.email}
                        onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                        required
                        autoComplete="username"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="login-password">Contraseña</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          id="login-password"
                          type={showPass ? 'text' : 'password'}
                          className="form-input"
                          placeholder="••••••••"
                          value={form.password}
                          onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                          required
                          autoComplete="current-password"
                          style={{ paddingRight: 44 }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(v => !v)}
                          aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          style={{
                            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-subtle)', padding: 4,
                          }}
                        >
                          {showPass ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                    </div>

                    {/* Error con intentos restantes */}
                    {error && (
                      <div className="login-error" role="alert">
                        <svg className="login-error-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <div className="login-error-body">
                          <strong>{error}</strong>
                          {errorData?.remaining != null && errorData.remaining > 0 && (
                            <span>
                              Te {errorData.remaining === 1 ? 'queda' : 'quedan'}{' '}
                              <b className="login-error-count">{errorData.remaining} {errorData.remaining === 1 ? 'intento' : 'intentos'}</b>{' '}
                              antes de que la cuenta se bloquee.
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: 4 }}>
                      {loading ? (
                        <><span className="spinner" style={{ width: 18, height: 18 }} /> Verificando...</>
                      ) : 'Ingresar al sistema'}
                    </button>
                  </form>

                  <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>
                    ¿No tienes cuenta?{' '}
                    <button type="button" onClick={() => switchTab('register')}
                      style={{ background: 'none', border: 'none', color: 'var(--primary-light)', fontWeight: 600, cursor: 'pointer', fontSize: 'inherit' }}>
                      Regístrate aquí
                    </button>
                  </p>
                  <p style={{ textAlign: 'center', marginTop: 8, fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>
                    <button type="button" onClick={() => switchTab('forgot')}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontWeight: 500, cursor: 'pointer', fontSize: 'inherit', textDecoration: 'underline' }}>
                      ¿Olvidaste tu contraseña?
                    </button>
                  </p>
                </>
              )}
            </>
          )}

          {/* ── REGISTER PANEL ── */}
          {tab === 'register' && (
            <>
              {!regSuccess && (
                <>
                  <h2 className="login-title">Crear cuenta</h2>
                  <p className="login-subtitle">Regístrate como auditor del sistema de transparencia</p>
                </>
              )}

              {regSuccess ? (
                <div className="reg-success" role="status">
                  <div className="reg-success-icon" aria-hidden="true">
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h2 className="reg-success-title">¡Cuenta creada!</h2>
                  <p className="reg-success-text">
                    Tu registro se completó correctamente. Ya puedes ingresar al sistema.
                  </p>

                  <dl className="reg-success-details">
                    <div>
                      <dt>Correo</dt>
                      <dd>{regSuccess}</dd>
                    </div>
                    <div>
                      <dt>Rol asignado</dt>
                      <dd><span className="reg-success-badge">Auditor</span></dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%' }}
                    onClick={() => {
                      const email = regSuccess;
                      switchTab('login');
                      setForm(p => ({ ...p, email, password: '' }));
                    }}
                  >
                    Iniciar sesión
                  </button>
                </div>
              ) : (
                <form className="login-form" onSubmit={handleRegister} autoComplete="off">
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-name">Nombre completo *</label>
                    <input
                      id="reg-name"
                      type="text"
                      className="form-input"
                      placeholder="Nombre Apellido"
                      value={regForm.fullName}
                      onChange={e => setRegForm(p => ({ ...p, fullName: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-email">Correo electrónico *</label>
                    <input
                      id="reg-email"
                      type="email"
                      className="form-input"
                      placeholder="usuario@institucion.edu.ec"
                      value={regForm.email}
                      onChange={e => setRegForm(p => ({ ...p, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-password">Contraseña *</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="reg-password"
                        type={showRegPass ? 'text' : 'password'}
                        className="form-input"
                        placeholder="Mínimo 6 caracteres"
                        value={regForm.password}
                        onChange={e => setRegForm(p => ({ ...p, password: e.target.value }))}
                        required
                        style={{ paddingRight: 44 }}
                      />
                      <button type="button" onClick={() => setShowRegPass(v => !v)}
                        aria-label={showRegPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-subtle)', padding: 4 }}>
                        {showRegPass ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </div>
                  <div className="password-rules">
                    <div style={{ marginBottom: 6, fontWeight: 600 }}>Tu contraseña debe contener:</div>
                    <ul className="password-rules-list">
                      <li style={{ color: isLen ? 'var(--success)' : 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isLen ? '✅' : '○'} Mínimo 8 caracteres
                      </li>
                      <li style={{ color: isUpper ? 'var(--success)' : 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isUpper ? '✅' : '○'} Una letra mayúscula
                      </li>
                      <li style={{ color: isLower ? 'var(--success)' : 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isLower ? '✅' : '○'} Una letra minúscula
                      </li>
                      <li style={{ color: isNum ? 'var(--success)' : 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isNum ? '✅' : '○'} Un número
                      </li>
                      <li style={{ color: isSpecial ? 'var(--success)' : 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isSpecial ? '✅' : '○'} Un carácter especial
                      </li>
                    </ul>
                  </div>
                  <div className="form-group" style={{ marginTop: 16, position: 'relative' }}>
                    <label className="form-label" htmlFor="reg-confirm">Confirmar contraseña *</label>
                    <input
                      id="reg-confirm"
                      type={showRegConfirmPass ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Repite tu contraseña"
                      value={regForm.confirm}
                      onChange={e => setRegForm(p => ({ ...p, confirm: e.target.value }))}
                      style={{ paddingRight: 44 }}
                      required
                    />
                    <button type="button" onClick={() => setShowRegConfirmPass(v => !v)}
                      aria-label={showRegConfirmPass ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                      style={{ position: 'absolute', right: 12, bottom: 7, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-subtle)', padding: 4 }}>
                      {showRegConfirmPass ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>

                  {regError && (
                    <div className="alert alert-danger" style={{ borderRadius: 'var(--radius)' }}>
                      ⚠️ {regError}
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary btn-lg" disabled={regLoading} style={{ width: '100%', marginTop: 4 }}>
                    {regLoading ? (
                      <><span className="spinner" style={{ width: 18, height: 18 }} /> Registrando...</>
                    ) : 'Crear cuenta'}
                  </button>
                </form>
              )}

              {!regSuccess && <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>
                ¿Ya tienes cuenta?{' '}
                <button type="button" onClick={() => switchTab('login')}
                  style={{ background: 'none', border: 'none', color: 'var(--primary-light)', fontWeight: 600, cursor: 'pointer', fontSize: 'inherit' }}>
                  Inicia sesión
                </button>
              </p>}
            </>
          )}

          {/* ── FORGOT PASSWORD PANEL ── */}
          {tab === 'forgot' && (
            <>
              {/* Back button */}
              <button
                type="button"
                onClick={() => switchTab('login')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none',
                  color: 'var(--text-subtle)', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 500,
                  padding: 0, marginBottom: 20,
                }}
              >
                ← Volver al inicio de sesión
              </button>

              {forgotSent ? (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <div style={{ fontSize: '3rem', marginBottom: 16 }}>📧</div>
                  <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--success)', marginBottom: 8 }}>
                    ¡Solicitud enviada!
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.6 }}>
                    Si el correo está registrado en el sistema, recibirás un enlace para
                    restablecer tu contraseña. Revisa también tu carpeta de spam.
                  </p>

                  {/* Link de prueba — solo visible en desarrollo */}
                  {forgotDevLink && (
                    <div style={{
                      background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)',
                      borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: 20, textAlign: 'left',
                    }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-light)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        🛠️ Modo desarrollo — link de prueba
                      </div>
                      <a
                        href={forgotDevLink}
                        style={{ fontSize: '0.8125rem', color: 'var(--primary-light)', wordBreak: 'break-all', lineHeight: 1.5 }}
                      >
                        {forgotDevLink}
                      </a>
                    </div>
                  )}

                  <button className="btn btn-primary" onClick={() => switchTab('login')}>
                    → Ir a iniciar sesión
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="login-title">Recuperar contraseña</h2>
                  <p className="login-subtitle">
                    Ingresa tu correo registrado y te enviaremos un enlace para restablecer tu contraseña.
                  </p>

                  <form className="login-form" onSubmit={handleForgot} autoComplete="off">
                    <div className="form-group">
                      <label className="form-label" htmlFor="forgot-email">Correo electrónico</label>
                      <input
                        id="forgot-email"
                        type="email"
                        className="form-input"
                        placeholder="usuario@institucion.edu.ec"
                        value={forgotEmail}
                        onChange={e => setForgotEmail(e.target.value)}
                        required
                        autoComplete="email"
                      />
                    </div>

                    {forgotError && (
                      <div className="alert alert-danger" style={{ borderRadius: 'var(--radius)' }}>
                        ⚠️ {forgotError}
                      </div>
                    )}

                    <button
                      id="btn-forgot-submit"
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={forgotLoading}
                      style={{ width: '100%', marginTop: 4 }}
                    >
                      {forgotLoading ? (
                        <><span className="spinner" style={{ width: 18, height: 18 }} /> Enviando...</>
                      ) : 'Enviar enlace de recuperación'}
                    </button>
                  </form>
                </>
              )}
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
