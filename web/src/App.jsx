import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import LoginModal from './components/LoginModal';
import { FestivalOverlay } from './components/Festival';
import { BannerPopup } from './components/BannerCarousel';
import PushPrompt from './components/PushPrompt';
import { PageLoader } from './components/ui';
import { useAuth } from './context/AuthContext';
import { useApp } from './context/AppContext';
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
const Packages = lazy(() => import('./pages/Packages'));
const SellFaster = lazy(() => import('./pages/SellFaster'));
const Orders = lazy(() => import('./pages/Orders'));
const Invoice = lazy(() => import('./pages/Invoice'));
const Pay = lazy(() => import('./pages/Pay'));
const Help = lazy(() => import('./pages/Help'));
const SavedSearches = lazy(() => import('./pages/SavedSearches'));
const SupportList = lazy(() => import('./pages/Support').then((m) => ({ default: m.SupportList })));
const SupportNew = lazy(() => import('./pages/Support').then((m) => ({ default: m.SupportNew })));
const SupportTicket = lazy(() => import('./pages/Support').then((m) => ({ default: m.SupportTicket })));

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
  const isPay = pathname.startsWith('/pay/');
  const { maintenance } = useApp();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (maintenance && !isPay) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-white p-6 text-center">
        <img src="/logo-full.png" alt="BuySellAdda" className="h-28 w-auto" />
        <h1 className="mt-6 text-2xl font-black text-ink">We'll be back shortly</h1>
        <p className="mt-2 max-w-md text-slate-500">BuySellAdda is getting an upgrade. Please check back in a few minutes.</p>
      </div>
    );
  }


  return (
    <div className="flex min-h-screen flex-col">
      {!isPost && !isPay && <Header />}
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
            <Route path="/packages" element={<Packages />} />
            <Route path="/help" element={<Help />} />
            <Route path="/pay/:id" element={<Pay />} />
            <Route path="/sell-faster/:id" element={<Protected><SellFaster /></Protected>} />
            <Route path="/orders" element={<Protected><Orders /></Protected>} />
            <Route path="/orders/:id" element={<Protected><Invoice /></Protected>} />
            <Route path="/support" element={<Protected><SupportList /></Protected>} />
            <Route path="/support/new" element={<Protected><SupportNew /></Protected>} />
            <Route path="/support/:id" element={<Protected><SupportTicket /></Protected>} />
            <Route path="/saved-searches" element={<Protected><SavedSearches /></Protected>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!isChat && !isPost && !isPay && <Footer />}
      <LoginModal />
      {!isPay && <><FestivalOverlay /><BannerPopup /><PushPrompt /></>}
    </div>
  );
}
