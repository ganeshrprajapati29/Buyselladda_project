import { API_BASE } from './api';

export const formatPrice = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;

export function imgUrl(u) {
  if (!u) return '/placeholder.svg';
  return /^https?:\/\//.test(u) ? u : `${API_BASE}${u}`;
}

export function timeAgo(d) {
  const date = new Date(d);
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  const days = Math.floor(s / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).toUpperCase();
}

export const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const locationText = (l) => [l?.locality, l?.city, l?.state].filter(Boolean).join(', ');

// <img onError={imgFallback}> swaps a broken image for the placeholder once
export function imgFallback(e) {
  if (!e.currentTarget.dataset.fallback) {
    e.currentTarget.dataset.fallback = '1';
    e.currentTarget.src = '/placeholder.svg';
  }
}
