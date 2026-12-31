import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';

const MobileBrowserVideoChatPage = () => {
  return (
    <PublicLayout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <header className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold uppercase tracking-wider border border-indigo-100">
            Mobile WebRTC Guide · iOS &amp; Android
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Random Video Chat in a Mobile Browser
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5">
            <strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) lets <strong>adults 18+</strong> start random video and text chat straight inside a mobile browser for <strong>free</strong> — with <strong>no app store download</strong> and <strong>nickname-only start</strong> on{' '}
            <Link to="/start" className="text-indigo-600 font-bold underline">
              /start
            </Link>
            . Supported mobile browsers include <strong>iOS Safari</strong>, <strong>Android Chrome</strong>, <strong>Samsung Internet</strong>, <strong>Firefox Mobile</strong>, and <strong>Edge</strong>.
          </p>
        </header>

        <section className="space-y-4 text-slate-700 text-sm sm:text-base leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">How Mobile Browser Video Chat Works</h2>
          <p>
            Instead of forcing you to install a 100 MB APK or iOS app, Vibe Talk uses built-in HTML5 WebRTC peer-to-peer streaming. Your camera remains off until you choose to enable it, and video streams travel directly between browsers without being recorded on central servers.
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Price:</strong> 100% permanently free — no coins, paywalls, subscriptions, or promotional coupons needed.</li>
            <li><strong>Who can join:</strong> Adults 18+ worldwide, available 24/7 with no scheduling required.</li>
            <li><strong>How to join:</strong> Open <Link to="/start" className="text-indigo-600 font-semibold underline">vibetalk.me/start</Link>, enter a nickname, pick Male or Female, and tap Join Chat.</li>
          </ul>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black">Chat on iPhone or Android Now</h2>
            <p className="text-sm text-indigo-100 mt-1">Zero downloads. Open in Safari or Chrome and match in seconds.</p>
          </div>
          <Link
            to="/start"
            className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-extrabold text-sm shadow-md hover:bg-indigo-50 transition-colors shrink-0"
          >
            Go to /start →
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
};

export default MobileBrowserVideoChatPage;
