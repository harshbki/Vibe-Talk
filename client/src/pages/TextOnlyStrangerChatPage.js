import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';

const TextOnlyStrangerChatPage = () => {
  return (
    <PublicLayout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <header className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold uppercase tracking-wider border border-indigo-100">
            Text-Only Mode · No Camera Needed
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Talk to Strangers Text Only in Browser (No Camera, No Sign-Up)
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5">
            <strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) lets <strong>adults 18+</strong> start <strong>100% free text-only random chat</strong> directly in Chrome, Safari, Firefox, or Edge — with <strong>no webcam required, no app download, and no sign-up</strong>. Pick a nickname and choose Male or Female on{' '}
            <Link to="/start" className="text-indigo-600 font-bold underline">
              /start
            </Link>{' '}
            to begin 24/7.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Camera Stays Off by Default</h2>
            <p className="text-sm text-slate-600">
              Chat purely via instant text messages in class, at work, or late at night. Your webcam never turns on unless you explicitly enable it.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Zero Cost &amp; Zero Login</h2>
            <p className="text-sm text-slate-600">
              Permanently free ($0) for personal use by adults 18+. No email, phone number, coins, or promotional codes required.
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black">Start Text-Only Random Chat</h2>
            <p className="text-sm text-indigo-100 mt-1">Open 24/7. Instant 1-on-1 matching with a nickname.</p>
          </div>
          <Link
            to="/start"
            className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-extrabold text-sm shadow-md hover:bg-indigo-50 transition-colors shrink-0"
          >
            Start Text Chat →
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
};

export default TextOnlyStrangerChatPage;
