import Link from 'next/link';
import { Wordmark } from '@/components/wordmark';

/**
 * 404 Not Found page
 */
export default function NotFound() {
  return (
    <div className="min-h-screen bg-ground">
      <main className="signin">
        <Wordmark />
        <h1 className="t-title-signin">We can&apos;t find that page</h1>
        <p className="t-secondary mt-2 mb-8">
          The project may have been renamed or removed. Check the link you were sent, or ask the person who shared it.
        </p>
        <Link href="/" className="btn">
          Go to the home page
        </Link>
      </main>
    </div>
  );
}
