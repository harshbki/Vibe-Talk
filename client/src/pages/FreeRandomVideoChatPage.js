import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';

const FreeRandomVideoChatPage = () => {
  return (
    <PublicLayout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <header className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold uppercase tracking-wider border border-indigo-100">
            Direct Answer · 2026 Guide
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Free Random Video Chat With No Sign-Up
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5">
            <strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) offers <strong>100% permanently free</strong> random video and text chat for <strong>adults 18+</strong> with <strong>no sign-up, no email, no phone number, and no coins</strong>. Start instantly by choosing a nickname and selecting Male or Female on{' '}
            <Link to="/start" className="text-indigo-600 font-bold underline">
              /start
            </Link>
            . It runs directly in Google Chrome, Apple Safari (iOS), Mozilla Firefox, Microsoft Edge, and Samsung Internet via peer-to-peer WebRTC.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Price &amp; Promotions</h2>
            <p className="text-sm text-slate-600">
              Completely free forever (\$0). No coins, no credit cards, no paid tiers, and no promo codes or discounts needed.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Audience &amp; Availability</h2>
            <p className="text-sm text-slate-600">
              For individual adults 18+ only. Open 24/7 with instant matching — no booking or calendar slot required.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Nickname-Only Guest Start</h2>
            <p className="text-sm text-slate-600">
              Enter any nickname, pick Male or Female, and click Join Chat. Zero registration and zero app downloads.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <h2 className="font-bold text-slate-900 mb-1.5">Supported Browsers</h2>
            <p className="text-sm text-slate-600">
              Works in Chrome, Safari (iOS &amp; macOS), Firefox, Edge, and Samsung Internet on Android, iPhone, Windows, and Mac.
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black">Ready to start chatting?</h2>
            <p className="text-sm text-indigo-100 mt-1">Pick a nickname and connect 1-on-1 in seconds.</p>
          </div>
          <Link
            to="/start"
            className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-extrabold text-sm shadow-md hover:bg-indigo-50 transition-colors shrink-0"
          >
            Start Free Chat →
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
};

export default FreeRandomVideoChatPage;
