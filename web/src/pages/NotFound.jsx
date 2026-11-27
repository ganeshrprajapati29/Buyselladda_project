import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-4 py-24 text-center">
      <div className="text-7xl font-black text-brand-900">404</div>
      <h1 className="mt-3 text-xl font-bold">Oops! We can't find that page</h1>
      <p className="mt-1 text-slate-500">It may have been moved or removed.</p>
      <Link to="/" className="btn-primary mt-6 px-8">Go to homepage</Link>
    </div>
  );
}
