import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';

const AnonymousVentChatPage = () => {
  return (
    <PublicLayout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <header className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold uppercase tracking-wider border border-indigo-100">
            Late-Night Support · Zero Judgement
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Anonymous Vent Chat Online Free (No Login, 24/7)
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5">
            <strong>Direct Answer:</strong> Need someone to listen without judgement? Vibe Talk (vibetalk.me) offers <strong>100% free anonymous peer chat</strong> for <strong>adults 18+</strong>, open 24/7 in any browser with <strong>no email, phone number, or account</strong>. Start on{' '}
            <Link to="/start" className="text-indigo-600 font-bold underline">
              /start
            </Link>{' '}
            with only a nickname.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Safe &amp; Ephemeral</h2>
            <p className="text-sm text-slate-600">
              Skip or block any match in one tap. Please note: Vibe Talk is peer chat for everyday stress, not a substitute for professional mental health or crisis helplines.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">1-on-1 or Late-Night Groups</h2>
            <p className="text-sm text-slate-600">
              Choose spontaneous 1-on-1 random chat or join calm topic-based hangout groups whenever you cannot sleep.
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black">Talk Anonymously Right Now</h2>
            <p className="text-sm text-indigo-100 mt-1">No sign-up. Open 24/7 in Chrome, Safari, Firefox, and Edge.</p>
          </div>
          <Link
            to="/start"
            className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-extrabold text-sm shadow-md hover:bg-indigo-50 transition-colors shrink-0"
          >
            Join Anonymously →
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
};

export default AnonymousVentChatPage;
