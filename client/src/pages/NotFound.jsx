import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-12 text-center">
      <p className="text-6xl font-black text-sahulat-green">404</p>
      <h1 className="mt-3 text-xl font-bold text-sahulat-ink">Page not found</h1>
      <p className="mt-1 text-sm text-slate-500">The page you are looking for does not exist.</p>
      <Link to="/" className="btn-primary mt-5">
        Back to home
      </Link>
    </div>
  );
}
