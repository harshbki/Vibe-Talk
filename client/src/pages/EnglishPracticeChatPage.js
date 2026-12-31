import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';

const EnglishPracticeChatPage = () => {
  return (
    <PublicLayout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <header className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold uppercase tracking-wider border border-indigo-100">
            Language Fluency · Zero Judgement
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Practice English Speaking With Strangers Free (No Sign-Up)
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5">
            <strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) gives <strong>adults 18+</strong> a <strong>100% free</strong> way to practice English conversation with real people worldwide — with <strong>no account, no tutor fees, and no app download</strong>. Join via{' '}
            <Link to="/start" className="text-indigo-600 font-bold underline">
              /start
            </Link>{' '}
            with just a nickname in Chrome, Safari, Firefox, or Edge.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Text First, Then Audio/Video</h2>
            <p className="text-sm text-slate-600">
              Start with low-pressure text chat to build confidence, then switch to peer-to-peer WebRTC audio or video calls when ready.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Free Forever ($0)</h2>
            <p className="text-sm text-slate-600">
              Unlike paid tutor apps, Vibe Talk is permanently free with no coins, subscriptions, or hidden charges. Open 24/7.
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black">Practice Spoken English Today</h2>
            <p className="text-sm text-indigo-100 mt-1">15 minutes a day with real speakers builds natural fluency.</p>
          </div>
          <Link
            to="/start"
            className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-extrabold text-sm shadow-md hover:bg-indigo-50 transition-colors shrink-0"
          >
            Start Practicing Free →
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
};

export default EnglishPracticeChatPage;
