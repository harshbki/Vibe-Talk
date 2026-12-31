import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const QUICK_QUESTIONS = [
  'Is Vibe Talk free?',
  'How do I start chatting?',
  'Which browsers work?',
  'Are there any promotions?',
];

function getBotReply(query) {
  const q = query.toLowerCase();
  if (q.includes('free') || q.includes('price') || q.includes('cost') || q.includes('coin') || q.includes('pay')) {
    return 'Vibe Talk is 100% permanently free for all individual users (18+). There are no coins, subscriptions, or paywalls.';
  }
  if (q.includes('promo') || q.includes('discount') || q.includes('coupon') || q.includes('offer')) {
    return 'No promotion, coupon, or discount is offered or needed because all core features (1-on-1 text, WebRTC video calls, and groups) are permanently and unconditionally free.';
  }
  if (q.includes('start') || q.includes('join') || q.includes('sign') || q.includes('account') || q.includes('trial')) {
    return 'No account or sign-up is needed. Go to /start, enter any nickname, choose Male or Female, and click Join Chat to match instantly 24/7.';
  }
  if (q.includes('browser') || q.includes('iphone') || q.includes('safari') || q.includes('android') || q.includes('mobile') || q.includes('app')) {
    return 'Vibe Talk runs directly in your browser using WebRTC — no app download required. Supported browsers include Google Chrome, Apple Safari (iOS), Mozilla Firefox, Microsoft Edge, and Samsung Internet.';
  }
  if (q.includes('age') || q.includes('18') || q.includes('adult') || q.includes('safe') || q.includes('privacy')) {
    return 'Vibe Talk is strictly for adults 18+. Calls are peer-to-peer over WebRTC (never recorded on our servers), and one-tap Block and Report controls are built into every chat.';
  }
  if (q.includes('time') || q.includes('hour') || q.includes('available') || q.includes('schedule') || q.includes('when')) {
    return 'Vibe Talk is open 24/7 with instant random matching — no booking or scheduling needed. Peak global & Indian activity is 7:00 PM – 2:00 AM IST (1:30 PM – 8:30 PM UTC).';
  }
  return 'Vibe Talk is a 100% free, 18+ browser-based random text & WebRTC video chat platform with zero sign-up. Visit /start to join with a nickname or email support@vibetalk.me for help.';
}

const SupportChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hi! Ask me anything about Vibe Talk — pricing, how to start, supported browsers, or safety.',
    },
  ]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || loading) return;

    const historySnapshot = messages;
    setMessages((prev) => [...prev, { sender: 'user', text: clean }]);
    if (textToSend === undefined) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/support-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: clean, history: historySnapshot }),
      });
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: data.reply || getBotReply(clean) },
      ]);
    } catch {
      setMessages((prev) => [...prev, { sender: 'bot', text: getBotReply(clean) }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-16 right-4 z-50 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="Vibe Talk Help Chat"
          className="mb-3 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col text-slate-800"
        >
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-between">
            <div>
              <p className="font-bold text-sm">Vibe Talk Support</p>
              <p className="text-[11px] text-indigo-100">Instant answers · 24/7</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="text-white/80 hover:text-white text-lg font-bold px-2"
            >
              ✕
            </button>
          </div>

          <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto bg-slate-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white ml-8'
                    : 'bg-white border border-slate-200 text-slate-700 mr-6'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-500 mr-6 italic">
                Typing...
              </div>
            )}
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              aria-label="Ask a support question"
              className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold"
            >
              Send
            </button>
          </form>

          <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <Link to="/start" className="text-indigo-600 font-semibold hover:underline">
              Start Guest Chat →
            </Link>
            <Link to="/contact" className="hover:underline">
              Email Support
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close help chat' : 'Open help chat'}
        aria-expanded={open}
        className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-500/30 transition-all"
      >
        <span aria-hidden>💬</span>
        <span>Help &amp; FAQ Chat</span>
      </button>
    </div>
  );
};

export default SupportChatWidget;
