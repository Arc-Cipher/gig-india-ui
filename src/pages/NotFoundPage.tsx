import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100vh-180px)] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">404 Error</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">Page not found</h1>
      <p className="mt-2 text-sm text-neutral-600 max-w-sm">
        Sorry, we could not find the page you are looking for. It might have been moved or deleted.
      </p>
      <div className="mt-6">
        <Link to="/">
          <Button size="md">Return home</Button>
        </Link>
      </div>
    </div>
  );
}
