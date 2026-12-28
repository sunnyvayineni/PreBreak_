import { Database, FileCode2, GitPullRequest, Home, MessageCircleQuestion, PlugZap, Share2, Zap } from 'lucide-react';

export const NAV = [
  { title: null, items: [{ href: '/dashboard', label: 'Overview', icon: Home }] },
  {
    title: 'Check a change',
    items: [
      { href: '/dashboard/impact', label: 'One component', icon: Zap },
      { href: '/dashboard/review', label: 'Pull request or diff', icon: GitPullRequest },
      { href: '/dashboard/api', label: 'New API version', icon: PlugZap },
      { href: '/dashboard/database', label: 'Database migration', icon: Database },
    ],
  },
  {
    title: 'Understand the code',
    items: [
      { href: '/dashboard/map', label: 'Map', icon: Share2 },
      { href: '/dashboard/code', label: 'Code and problems', icon: FileCode2 },
      { href: '/dashboard/ask', label: 'Ask a question', icon: MessageCircleQuestion },
    ],
  },
];
