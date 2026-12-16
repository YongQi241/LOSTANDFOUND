import React, { lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './styles.css';
import { AuthProvider, Protected } from './lib/auth';
import { Layout } from './components/Layout';
import { StatePanel } from './components/ui';
import { Home } from './pages/Home';
const AuthPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.AuthPage })));
const VerifyEmail = lazy(() => import('./pages/Auth').then(m => ({ default: m.VerifyEmail })));
const PostForm = lazy(() => import('./pages/PostForm').then(m => ({ default: m.PostForm })));
const PostDetail = lazy(() => import('./pages/PostDetail').then(m => ({ default: m.PostDetail })));
const MyPosts = lazy(() => import('./pages/MyPosts').then(m => ({ default: m.MyPosts })));
const MyClaims = lazy(() => import('./pages/MyPosts').then(m => ({ default: m.MyClaims })));
const Claims = lazy(() => import('./pages/Claims').then(m => ({ default: m.Claims })));
const SchoolRequest = lazy(() => import('./pages/SchoolRequest').then(m => ({ default: m.SchoolRequest })));
const Students = lazy(() => import('./pages/Students').then(m => ({ default: m.Students })));
const AdminLayout = lazy(() => import('./pages/Admin').then(m => ({ default: m.AdminLayout })));
const Categories = lazy(() => import('./pages/Admin').then(m => ({ default: m.Categories })));
const Moderation = lazy(() => import('./pages/Admin').then(m => ({ default: m.Moderation })));
const SchoolRequests = lazy(() => import('./pages/Admin').then(m => ({ default: m.SchoolRequests })));

const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15000, refetchOnWindowFocus: true } } });
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={client}><BrowserRouter><AuthProvider>
  <Routes><Route element={<Layout />}>
    <Route index element={<Home />} /><Route path="login" element={<AuthPage />} /><Route path="register" element={<AuthPage register />} />
    <Route path="verify-email" element={<VerifyEmail />} /><Route path="auth/confirm" element={<VerifyEmail />} />
    <Route path="posts/new" element={<Protected><PostForm /></Protected>} /><Route path="posts/:id" element={<PostDetail />} />
    <Route path="posts/:id/edit" element={<Protected><PostForm /></Protected>} /><Route path="posts/:id/claims" element={<Protected><Claims /></Protected>} />
    <Route path="my-posts" element={<Protected><MyPosts /></Protected>} /><Route path="my-posts/:id" element={<Protected><PostDetail managed /></Protected>} />
    <Route path="my-claims" element={<Protected><MyClaims /></Protected>} /><Route path="school-request" element={<SchoolRequest />} />
    <Route path="admin" element={<Protected admin><AdminLayout /></Protected>}><Route index element={<Moderation />} /><Route path="users" element={<Students />} /><Route path="categories" element={<Categories />} /><Route path="school-requests" element={<SchoolRequests />} /></Route>
    <Route path="*" element={<StatePanel title="Không tìm thấy trang" detail="Vui lòng dùng thanh điều hướng để tiếp tục." />} />
  </Route></Routes>
  </AuthProvider></BrowserRouter></QueryClientProvider></React.StrictMode>);
