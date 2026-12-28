import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-3xl font-bold">This page does not exist</h1>
      <p>The address may be old or mistyped.</p>
      <Link href="/dashboard" className="btn-main w-fit">
        Go to the overview
      </Link>
    </main>
  );
}
