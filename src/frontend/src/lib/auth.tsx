import { createContext, useContext, useSyncExternalStore, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { api, getSession, saveSession, subscribeSession, ApiError } from './api';
import type { Actor, Session } from './types';
import { StatePanel } from '../components/ui';

const AuthContext = createContext<{ actor: Actor | null; loading: boolean; error: unknown; retry: () => unknown; login: (input: { email: string; password: string }) => Promise<Actor>; logout: () => Promise<void> }>({ actor: null, loading: false, error: null, retry: () => {}, login: async () => { throw new Error(); }, logout: async () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeSession, getSession);
  const client = useQueryClient();
  const profile = useQuery({ queryKey: ['profile', session?.access_token], queryFn: () => api<Actor>('/auth/me'), enabled: Boolean(session), staleTime: 30000, retry: false });
  useEffect(() => {
    if (profile.error instanceof ApiError && [401, 403, 404].includes(profile.error.status)) { saveSession(null); client.clear(); }
  }, [profile.error, client]);
  async function login(input: { email: string; password: string }) {
    const tokens = await api<Session>('/auth/login', { method: 'POST', body: input, anonymous: true });
    client.clear(); saveSession(tokens);
    try { const actor = await api<Actor>('/auth/me'); client.setQueryData(['profile', tokens.access_token], actor); return actor; }
    catch (error) { saveSession(null); throw error; }
  }
  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); }
    finally { saveSession(null); client.clear(); }
  }
  return <AuthContext.Provider value={{ actor: session ? profile.data || null : null, loading: Boolean(session) && profile.isPending, error: session ? profile.error : null, retry: () => profile.refetch(), login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
export function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { actor, loading, error, retry } = useAuth(); const location = useLocation();
  if (loading) return <StatePanel title="Đang kiểm tra phiên đăng nhập…" loading />;
  if (error) return <StatePanel title="Chưa kiểm tra được phiên đăng nhập" detail="Máy chủ tạm thời chưa sẵn sàng. Vui lòng thử lại." retry={retry} />;
  if (!actor) return <Navigate to={'/login?returnTo=' + encodeURIComponent(location.pathname + location.search)} replace />;
  if (admin && actor.role !== 'ADMIN') return <StatePanel title="Bạn không có quyền vào trang quản trị" detail="Trang này chỉ dành cho quản trị viên." />;
  return children;
}
