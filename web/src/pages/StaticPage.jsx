import { useParams } from 'react-router-dom';
import NotFound from './NotFound';

const PAGES = {
  about: ['About Buyselladda', ['Buyselladda is a free online marketplace where people buy and sell cars, bikes, mobiles, electronics, furniture, property, jobs and services in their own city.', 'Our goal is to make buying and selling simple, quick and safe for everyone in India.']],
  safety: ['Safety tips', ['Always meet the buyer or seller in a safe, public place, preferably during the day.', 'Inspect the product carefully before paying. Never pay in advance for an item you have not seen.', 'Never share OTPs, UPI PINs, bank or card details with anyone. Buyselladda will never ask for them.', 'Be careful with offers that look too good to be true. Report suspicious ads and users with the Report button.']],
  contact: ['Contact us', ['For help with your account or ads, email support@buyselladda.com.', 'We usually reply within 24 hours.']],
  help: ['Help center', ['How do I post an ad? Click SELL, choose a category, add details, photos, price and location, then press Post now.', 'How do I edit or delete my ad? Go to My Ads, open the menu on your ad and choose Edit or Delete.', 'How do I feature my ad? In My Ads, click "Sell faster" on any live ad and choose a package.', 'How do I contact a seller? Open the ad and press "Chat with seller".']],
  terms: ['Terms of use', ['By using Buyselladda you agree to post only genuine items that you are legally allowed to sell.', 'Prohibited items, misleading ads and spam will be removed and the account may be suspended.', 'Buyselladda is a platform connecting buyers and sellers and is not a party to any transaction between users.']],
  privacy: ['Privacy policy', ['We collect the information you give us (name, phone, email, ads and chats) to run the service.', 'Your phone number is only shown to logged-in users when you allow it in your settings.', 'We never sell your personal data. You can request deletion of your account at any time by contacting support.']],
};

export default function StaticPage() {
  const { slug } = useParams();
  const page = PAGES[slug];
  if (!page) return <NotFound />;
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="mb-6 text-3xl font-black text-slate-900">{page[0]}</h1>
      <div className="card space-y-4 p-6 leading-relaxed text-slate-700">{page[1].map((p) => <p key={p}>{p}</p>)}</div>
    </div>
  );
}
