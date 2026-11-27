import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import LoginModal from './components/LoginModal';
import { PageLoader } from './components/ui';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';

const Listing = lazy(() => import('./pages/Listing'));
const AdDetail = lazy(() => import('./pages/AdDetail'));
const PostAd = lazy(() => import('./pages/PostAd'));
const MyAds = lazy(() => import('./pages/MyAds'));
const Favorites = lazy(() => import('./pages/Favorites'));
const Chat = lazy(() => import('./pages/Chat'));
const Profile = lazy(() => import('./pages/Profile'));
const EditProfile = lazy(() => import('./pages/EditProfile'));
const Notifications = lazy(() => import('./pages/Notifications'));
const StaticPage = lazy(() => import('./pages/StaticPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Protected({ children }) {
  const { user, loading, setLoginOpen } = useAuth();
  useEffect(() => {
    if (!loading && !user) setLoginOpen(true);
  }, [loading, user, setLoginOpen]);
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { pathname } = useLocation();
  const isChat = pathname.startsWith('/chat');
  const isPost = pathname.startsWith('/post') || pathname.startsWith('/edit');

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      {!isPost && <Header />}
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/ads" element={<Listing />} />
            <Route path="/category/:slug" element={<Listing />} />
            <Route path="/item/:id" element={<AdDetail />} />
            <Route path="/profile/:id" element={<Profile />} />
            <Route path="/post" element={<Protected><PostAd /></Protected>} />
            <Route path="/edit/:id" element={<Protected><PostAd /></Protected>} />
            <Route path="/my-ads" element={<Protected><MyAds /></Protected>} />
            <Route path="/favorites" element={<Protected><Favorites /></Protected>} />
            <Route path="/chat" element={<Protected><Chat /></Protected>} />
            <Route path="/chat/:id" element={<Protected><Chat /></Protected>} />
            <Route path="/settings" element={<Protected><EditProfile /></Protected>} />
            <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
            <Route path="/page/:slug" element={<StaticPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!isChat && !isPost && <Footer />}
      <LoginModal />
    </div>
  );
}
