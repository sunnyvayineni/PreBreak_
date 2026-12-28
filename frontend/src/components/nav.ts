import {
  ClipboardList,
  Database,
  FileCode2,
  FolderOpen,
  GitPullRequest,
  Home,
  MessageCircleQuestion,
  PlugZap,
  Share2,
  Zap,
} from 'lucide-react';

/** Every page of the app. The hint says in a few words what the page is for. */
export const NAV = [
  {
    title: 'Your project',
    items: [
      { href: '/dashboard', label: 'Overview', hint: 'Health and top problems', icon: Home },
      { href: '/dashboard/projects', label: 'Projects', hint: 'Add code or switch project', icon: FolderOpen },
    ],
  },
  {
    title: 'Check before you change',
    items: [
      { href: '/dashboard/impact', label: 'Function or class', hint: 'See what depends on it', icon: Zap },
      { href: '/dashboard/review', label: 'Pull request', hint: 'Is it safe to merge?', icon: GitPullRequest },
      { href: '/dashboard/api', label: 'API version', hint: 'Will the apps still work?', icon: PlugZap },
      { href: '/dashboard/database', label: 'Database migration', hint: 'Is the SQL safe to run?', icon: Database },
    ],
  },
  {
    title: 'Understand the code',
    items: [
      { href: '/dashboard/map', label: 'Map', hint: 'How the parts connect', icon: Share2 },
      { href: '/dashboard/code', label: 'Code and problems', hint: 'What to fix, line by line', icon: FileCode2 },
      { href: '/dashboard/ask', label: 'Ask a question', hint: 'In your own words', icon: MessageCircleQuestion },
      { href: '/dashboard/report', label: 'Report', hint: 'Print it or share it', icon: ClipboardList },
    ],
  },
];
