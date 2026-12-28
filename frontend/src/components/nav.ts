export const NAV = [
  { title: null, items: [{ href: '/dashboard', label: 'Overview' }] },
  {
    title: 'Check a change',
    items: [
      { href: '/dashboard/impact', label: 'One component' },
      { href: '/dashboard/review', label: 'Pull request or diff' },
      { href: '/dashboard/api', label: 'New API version' },
      { href: '/dashboard/database', label: 'Database migration' },
    ],
  },
  {
    title: 'Understand the code',
    items: [
      { href: '/dashboard/map', label: 'Map' },
      { href: '/dashboard/code', label: 'Code and problems' },
      { href: '/dashboard/ask', label: 'Ask a question' },
    ],
  },
];
