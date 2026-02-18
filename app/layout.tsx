import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Medical Bill Auditor',
  description: 'Deterministic medical bill audit and overcharge detection',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="bg-primary text-white shadow">
          <nav className="container max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="text-2xl font-bold">
              <a href="/">💊 Medical Bill Auditor</a>
            </div>
            <ul className="flex gap-6">
              <li><a href="/" className="hover:text-gray-200">Home</a></li>
              <li><a href="/bills" className="hover:text-gray-200">My Bills</a></li>
              <li><a href="/settings" className="hover:text-gray-200">Settings</a></li>
            </ul>
          </nav>
        </header>

        <main className="container max-w-6xl mx-auto px-4 py-8">
          {children}
        </main>

        <footer className="bg-gray-900 text-white mt-12">
          <div className="container max-w-6xl mx-auto px-4 py-6 text-center text-sm">
            <p>Medical Bill Auditor © 2026 | <a href="#" className="hover:text-gray-300">Privacy Policy</a> | <a href="#" className="hover:text-gray-300">Github</a></p>
            <p className="mt-2 text-gray-400">⚠️ This is an audit helper, not medical or legal advice. Always verify findings with your provider.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
