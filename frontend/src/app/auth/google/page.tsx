import type { Metadata } from 'next';
import { GoogleReturn } from '@/components/GoogleReturn';

export const metadata: Metadata = { title: 'Sign in with Google' };

export default function Page() {
  return <GoogleReturn />;
}
