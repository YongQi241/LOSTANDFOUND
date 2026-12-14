import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail, ShieldCheck, Tag } from 'lucide-react';
import { api, ApiError, UserFacingError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ErrorNotice, Field, Notice, Submit } from '../components/ui';

const email = z.email('Nhập địa chỉ thư điện tử hợp lệ.').max(254, 'Địa chỉ thư điện tử tối đa 254 ký tự.');
const loginSchema = z.object({ email, password: z.string().min(1, 'Nhập mật khẩu.') });
const registerSchema = loginSchema.extend({ full_name: z.string().trim().min(1, 'Nhập họ tên.').max(150, 'Họ tên tối đa 150 ký tự.'), password: z.string().min(8, 'Mật khẩu cần tối thiểu 8 ký tự.').max(128, 'Mật khẩu tối đa 128 ký tự.'), confirm_password: z.string() })
  .refine(value => value.password === value.confirm_password, { path: ['confirm_password'], message: 'Mật khẩu xác nhận không khớp.' });

export function AuthPage({ register: signup = false }: { register?: boolean }) {
  const navigate = useNavigate(); const [params] = useSearchParams(); const auth = useAuth();
  const [error, setError] = useState<unknown>();
  const loginForm = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const signupForm = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  const form = signup ? signupForm : loginForm;
  const title = signup ? 'Tạo tài khoản' : 'Chào mừng trở lại';
  const safeReturn = params.get('returnTo');
  async function submit(raw: z.infer<typeof loginSchema> | z.infer<typeof registerSchema>) {
    setError(null);
    try {
      if (signup) {
        const result = await api<{ email_status: string }>('/auth/register', { method: 'POST', body: raw, anonymous: true });
        navigate('/verify-email', { state: { email: raw.email, emailFailed: result.email_status === 'FAILED' } });
      } else {
        const actor = await auth.login(raw);
        navigate(safeReturn?.startsWith('/') && !safeReturn.startsWith('//') ? safeReturn : actor.role === 'ADMIN' ? '/admin' : '/', { replace: true });
      }
    } catch (e) { setError(e); }
  }
  return <section className="auth-layout container"><aside className="auth-intro"><span className="intro-tag"><Tag size={36} aria-hidden="true" /></span><p className="auth-tagline">{signup ? 'Mỗi món đồ đều có đường về.' : 'Tìm lại đồ.\nKết nối lại niềm vui.'}</p><p>Cùng cộng đồng đại học tìm và trao trả những món đồ thất lạc.</p><div className="intro-note"><ShieldCheck aria-hidden="true" /><span>Thông tin liên hệ được bảo vệ và chỉ mở khi yêu cầu nhận đồ được chấp nhận.</span></div></aside>
    <div className="form-card auth-card"><p className="eyebrow">US-RECOVERY</p><h1>{title}</h1><p className="muted">{signup ? 'Dùng địa chỉ thư điện tử do trường tham gia hệ thống cấp.' : 'Đăng nhập bằng địa chỉ thư điện tử do trường cấp.'}</p><ErrorNotice error={error} />
      <form noValidate onSubmit={form.handleSubmit(submit)}>
        {Object.keys(form.formState.errors).length > 0 && <p role="alert" className="field-error">Còn {Object.keys(form.formState.errors).length} ô cần sửa. Kiểm tra các ô được đánh dấu bên dưới.</p>}
        {signup && <Field label="Họ tên" name="full_name" error={signupForm.formState.errors.full_name?.message}><input id="full_name" autoComplete="name" aria-invalid={!!signupForm.formState.errors.full_name} aria-describedby={signupForm.formState.errors.full_name ? 'full_name-error' : undefined} {...signupForm.register('full_name')} /></Field>}
        <Field label="Thư điện tử của trường" name="email" error={form.formState.errors.email?.message}><input id="email" type="email" autoComplete="email" placeholder="ban@student.hcmus.edu.vn" aria-invalid={!!form.formState.errors.email} aria-describedby={form.formState.errors.email ? 'email-error' : undefined} {...(signup ? signupForm.register('email') : loginForm.register('email'))} /></Field>
        <Field label="Mật khẩu" name="password" error={form.formState.errors.password?.message} hint={signup ? 'Tối thiểu 8 ký tự.' : undefined}><input id="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} aria-invalid={!!form.formState.errors.password} aria-describedby={form.formState.errors.password ? 'password-error' : signup ? 'password-hint' : undefined} {...(signup ? signupForm.register('password') : loginForm.register('password'))} /></Field>
        {signup && <Field label="Xác nhận mật khẩu" name="confirm_password" error={signupForm.formState.errors.confirm_password?.message}><input id="confirm_password" type="password" autoComplete="new-password" aria-invalid={!!signupForm.formState.errors.confirm_password} aria-describedby={signupForm.formState.errors.confirm_password ? 'confirm_password-error' : undefined} {...signupForm.register('confirm_password')} /></Field>}
        <Submit pending={form.formState.isSubmitting}>{signup ? 'Đăng ký' : 'Đăng nhập'}</Submit>
      </form>
      {!signup && error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED' && <Link to="/verify-email">Gửi lại thư xác minh</Link>}
      <p className="auth-switch">{signup ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <Link to={signup ? '/login' : '/register'}>{signup ? 'Đăng nhập' : 'Đăng ký ngay'}</Link></p>
    </div></section>;
}

export function VerifyEmail() {
  const [params] = useSearchParams(); const hash = params.get('token_hash');
  const info = useLocation().state as { email?: string; emailFailed?: boolean } | null;
  const [status, setStatus] = useState<'idle' | 'checking' | 'success' | 'error'>(hash ? 'checking' : 'idle');
  const [error, setError] = useState<unknown>(info?.emailFailed ? new UserFacingError('Tài khoản đã được tạo nhưng chưa gửi được thư xác minh. Vui lòng gửi lại sau ít phút.') : null); const [sent, setSent] = useState(false); const started = useRef(false);
  const form = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email })), defaultValues: { email: info?.email || '' } });
  useEffect(() => {
    if (!hash || started.current) return;
    started.current = true;
    void api('/auth/confirm', { method: 'POST', body: { token_hash: hash }, anonymous: true }).then(() => setStatus('success')).catch(e => { setError(e); setStatus('error'); });
  }, [hash]);
  return <section className="container narrow"><div className="form-card centered"><div className="large-symbol">{status === 'success' ? <CheckCircle2 /> : <Mail />}</div>
    <h1>{status === 'success' ? 'Xác minh thành công' : status === 'checking' ? 'Đang xác minh địa chỉ thư điện tử…' : status === 'error' ? 'Liên kết chưa hợp lệ' : 'Kiểm tra hộp thư của bạn'}</h1>
    <p className="muted">{status === 'success' ? 'Tài khoản đã được xác minh. Bạn có thể đăng nhập và bắt đầu tìm đồ.' : 'Mở liên kết xác minh trong thư gửi đến hộp thư của trường. Nếu chưa thấy thư, hãy kiểm tra mục thư rác hoặc yêu cầu gửi lại.'}</p>
    <ErrorNotice error={error} />{status === 'success' ? <Link className="button primary" to="/login">Đến trang đăng nhập</Link> : status !== 'checking' && <>
      {sent && <Notice>Nếu tài khoản đủ điều kiện, thư xác minh đã được gửi.</Notice>}
      <form noValidate onSubmit={form.handleSubmit(async data => { setError(null); try { await api('/auth/resend', { method: 'POST', body: data, anonymous: true }); setSent(true); } catch (e) { setError(e); } })}>
        <Field label="Thư điện tử của trường" name="resend-email" error={form.formState.errors.email?.message}><input id="resend-email" type="email" autoComplete="email" {...form.register('email')} /></Field><Submit pending={form.formState.isSubmitting}>Gửi lại thư xác minh</Submit>
      </form></>}
  </div></section>;
}
