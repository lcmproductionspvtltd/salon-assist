import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-40 text-center space-y-4">
      <h1 className="text-6xl font-black bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">404</h1>
      <p className="text-gray-500 font-medium">This page took a spa day. Let's get you back.</p>
      <Link to="/" className="inline-block px-6 py-3 bg-gradient-to-r from-brand-600 to-accent-600 text-white font-bold rounded-2xl shadow-lg">Back to Explore</Link>
    </div>
  );
}
