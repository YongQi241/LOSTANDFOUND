import { Suspense, useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LoaderCircle, LogOut, Menu, Plus, Tag, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { StatePanel } from './ui';
import { CancellationNotice } from './CancellationNotice';
import { getAccountWarning, subscribeSession } from '../lib/api';
import './accounts.css';

export function Layout() {
  const { actor, logout } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const warning = useSyncExternalStore(subscribeSession, getAccountWarning);
  const [menu, setMenu] = useState(false); const main = useRef<HTMLElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const accountLabel = signingOut ? 'Đang đăng xuất…' : actor?.full_name;
  useEffect(() => { main.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [location.pathname]);
  const close = () => setMenu(false);
  async function handleLogout() {
    close();
    setSigningOut(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } finally { setSigningOut(false); }
  }
  return <><a className="skip-link" href="#main-content">Bỏ qua đến nội dung chính</a>
    <header className="site-header"><div className="header-inner">
      <Link to="/" className="brand" onClick={close} aria-label="US-Recovery, trang chủ"><span className="brand-mark"><Tag size={24} strokeWidth={2.5} aria-hidden="true" /></span><span>US-Recovery</span></Link>
      <button className="icon-button mobile-menu" aria-label={menu ? 'Đóng trình đơn' : 'Mở trình đơn'} aria-expanded={menu} aria-controls="main-navigation" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      <nav id="main-navigation" className={'main-navigation' + (menu ? ' expanded' : '')} aria-label="Điều hướng chính">
        <NavLink to="/" end onClick={close}>Tìm đồ</NavLink>
        {actor && <><NavLink to="/my-posts" onClick={close}>Bài đăng của tôi</NavLink><NavLink to="/my-claims" onClick={close}>Yêu cầu của tôi</NavLink></>}
        {actor?.role === 'ADMIN' && <NavLink to="/admin" onClick={close}>Quản trị</NavLink>}
      </nav>
      <div className="header-actions">{actor ? <><Link className="button primary compact" to="/posts/new" onClick={close}><Plus size={18} aria-hidden="true" />Đăng bài</Link>
        <span className="avatar" aria-hidden="true">{actor.full_name.trim().charAt(0).toUpperCase()}</span>
        <span className={signingOut ? 'account-name signing-out' : 'account-name'} title={accountLabel} aria-live="polite">{accountLabel}</span>
        <button className="icon-button logout" type="button" disabled={signingOut} aria-busy={signingOut}
          aria-label={signingOut ? 'Đang đăng xuất' : 'Đăng xuất'} onClick={handleLogout}>
          {signingOut ? <LoaderCircle className="spin" size={20} aria-hidden="true" /> : <LogOut size={20} aria-hidden="true" />}
        </button></> : <Link className="button secondary compact" to="/login" onClick={close}>Đăng nhập</Link>}</div>
    </div>
      {actor && <div className="mobile-account-name" aria-live="polite">{accountLabel}</div>}
    </header>
    {warning && <div className="container notice error" role="alert">{warning}</div>}
    {actor?.notifications_enabled && <CancellationNotice key={actor.user_id} userId={actor.user_id} />}
    <main id="main-content" ref={main} tabIndex={-1}><Suspense fallback={<StatePanel loading title="Đang mở trang…" />}><Outlet /></Suspense></main>
    <footer className="site-footer"><div className="container footer-inner"><span>© {new Date().getFullYear()} US-Recovery</span><Link to="/school-request">Đề nghị thêm trường</Link></div></footer>
  </>;
}
