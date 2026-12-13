import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/api';
import { PageLoader } from '../components/ui';
import NotFound from './NotFound';

export default function StaticPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(undefined);
  useEffect(() => { setPage(undefined); api.get(`/pages/${slug}`).then(({ data }) => setPage(data.page)).catch(() => setPage(null)); }, [slug]);
  if (page === undefined) return <PageLoader />;
  if (!page) return <NotFound />;
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="mb-6 text-3xl font-black text-ink">{page.title}</h1>
      <div className="card space-y-4 p-6 leading-relaxed text-slate-700 sm:p-8">
        {page.content.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
      </div>
    </div>
  );
}
