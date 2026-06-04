import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AgentClinic',
  description: 'LLM-powered task management',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-slate-950 text-slate-100 antialiased">
        <div className="min-h-full flex flex-col">
          <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
            <a href="/" className="text-lg font-semibold tracking-tight text-white hover:text-slate-200">
              AgentClinic
            </a>
            <a href="/settings" className="text-sm text-slate-400 hover:text-slate-200 transition-colors">
              Settings
            </a>
          </header>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
