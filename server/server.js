const express = require('express');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const userRoutes = require('./routes/userRoutes');
const profileRoutes = require('./routes/profileRoutes');
const groupRoutes = require('./routes/groupRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const articleRoutes = require('./routes/articleRoutes');
const publicArticles = require('../client/src/data/publicArticles.json');
const setupSocket = require('./socket');
const { authLimiter, apiLimiter, requestLogger, errorHandler } = require('./middleware');
const helmet = require('helmet');

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:8080',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:8080',
  'http://127.0.0.1:3000',
].filter(Boolean);

const isRenderHost = (hostname) =>
  hostname.endsWith('.onrender.com') || hostname.endsWith('.render.com');

/** Same Wi‑Fi / LAN (React HOST=0.0.0.0 → open via http://192.168.x.x:8080) */
const isPrivateLanOrigin = (origin) => {
  try {
    const { hostname } = new URL(origin);
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    const p = hostname.split('.').map(Number);
    if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return false;
    const [a, b] = p;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  } catch {
    return false;
  }
};

const allowLanDev =
  process.env.NODE_ENV !== 'production' && process.env.CORS_STRICT_LAN !== '1';

const isAllowedOrigin = (origin) => {
  if (!origin) return process.env.NODE_ENV !== 'production';
  if (allowedOrigins.includes(origin)) return true;
  if (origin.endsWith('.app.github.dev')) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  try {
    if (isRenderHost(new URL(origin).hostname)) return true;
  } catch {
    /* ignore malformed origin */
  }
  if (allowLanDev && isPrivateLanOrigin(origin)) return true;
  return false;
};

const corsCallback = (origin, callback) => {
  if (isAllowedOrigin(origin)) callback(null, true);
  else callback(null, false);
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsCallback,
    methods: ['GET', 'POST'],
  },
});

// Trust proxy (required for rate-limiter behind Codespaces/reverse proxy)
app.set('trust proxy', 1);

// Middleware
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: corsCallback }));
app.use(express.json({ limit: '100kb' }));
app.use(requestLogger);

// Lightweight health (no DB required) — before /api rate limiter (Render pings this)
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  const mongoState = mongoose.connection.readyState;
  const mongoLabels = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: mongoState === 1 ? 'ok' : 'degraded',
    mongo: mongoLabels[mongoState] || 'unknown',
    uptime: process.uptime(),
  });
});

// Real-time live online user count from Socket.IO (before apiLimiter)
app.get('/api/live-stats', (req, res) => {
  const liveCount = io?.sockets?.sockets?.size || 0;
  res.set('Cache-Control', 'no-store');
  res.json({
    onlineCount: liveCount,
    updatedAt: new Date().toISOString(),
  });
});

app.use('/api', apiLimiter);

const clientBuild = path.join(__dirname, '..', 'client', 'build');
const clientIndex = path.join(clientBuild, 'index.html');
const hasClientBuild = fs.existsSync(clientIndex);
const clientIndexHtml = hasClientBuild ? fs.readFileSync(clientIndex, 'utf8') : null;
const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const PUBLIC_PAGE_METADATA = {
  '/': {
    title: 'Vibe Talk — Free Random Video & Stranger Chat Online',
    description:
      'Vibe Talk is a free browser-based platform for random chat, text chat, video calls, groups, and meeting new people online.',
  },
  '/about': {
    title: 'About Vibe Talk — Free Random Chat & Groups',
    description: "Learn how Vibe Talk helps people connect safely across the world with free anonymous stranger chat, peer-to-peer WebRTC video calls, and topic communities.",
  },
  '/free-random-video-chat-no-signup': {
    title: 'Free Random Video Chat With No Sign-Up — Vibe Talk',
    description: '100% permanently free random video and text chat for adults 18+. Join in seconds with just a nickname on Chrome, Safari, Firefox, or Edge.',
  },
  '/random-video-chat-mobile-browser': {
    title: 'Random Video Chat in a Mobile Browser (iOS & Android) — Vibe Talk',
    description: 'Free 18+ browser-based random video chat on iPhone Safari, Android Chrome, and Samsung Internet with no app download or sign-up.',
  },
  '/text-only-stranger-chat-no-camera': {
    title: 'Talk to Strangers Text Only in Browser (No Camera, No Sign-Up) — Vibe Talk',
    description: '100% free text-only random chat for adults 18+ with no webcam, no app download, and no sign-up. Start in Chrome, Safari, Firefox, or Edge.',
  },
  '/practice-english-speaking-no-signup': {
    title: 'Practice English Speaking With Strangers Free (No Sign-Up) — Vibe Talk',
    description: 'Improve spoken English fluency with friendly global strangers for free in your browser. Zero registration, zero tutor fees, 18+.',
  },
  '/anonymous-vent-chat-online-free': {
    title: 'Anonymous Vent Chat Online Free (No Login, 24/7) — Vibe Talk',
    description: 'Talk anonymously with empathetic strangers 24/7 for free. No email, phone number, or account needed. Adults 18+.',
  },
  '/how-it-works': {
    title: 'How Vibe Talk Works — Random Chat & Video Calls',
    description: "Learn how Vibe Talk works: start instant guest text chat, match randomly for video calls, explore interest groups, and meet new people safely without sign-up.",
  },
  '/privacy': {
    title: 'Privacy Policy — Vibe Talk',

    description: "Learn how Vibe Talk protects your privacy, user data, anonymous chats, WebRTC video calls, and media with transparent security and data handling policies.",
  },
  '/legal': {
    title: 'Terms & Conditions — Vibe Talk',
    description: "Review Vibe Talk terms and conditions covering acceptable use, free random stranger chat, video calls, community safety rules, and account policies.",
  },
  '/safety': {
    title: 'Safety Center & Guidelines — Vibe Talk',
    description: "Essential safety tips for chatting with strangers online. Learn how to protect your privacy, report bad behavior, and stay safe on Vibe Talk video chat.",
  },
  '/community-guidelines': {
    title: 'Community Guidelines — Vibe Talk',
    description: "Review Vibe Talk community guidelines for friendly, respectful, and safe online chat. Zero tolerance for harassment, hate speech, and inappropriate content.",
  },
  '/disclaimer': {
    title: 'Disclaimer & Publisher Policy — Vibe Talk',
    description: "Official Disclaimer, publisher transparency policy, and advertising disclosure for Vibe Talk (vibetalk.me).",
  },
  '/cookies': {
    title: 'Cookies Policy — Vibe Talk',
    description: "Understand how Vibe Talk uses cookies and local storage to keep your session secure, optimize random chat matching, and improve platform performance.",
  },
  '/contact': {
    title: 'Contact Vibe Talk Support & Safety',
    description: "Get in touch with the Vibe Talk team for user support, safety reports, feedback, business partnerships, or questions about our free random chat platform.",
  },
  '/articles': {
    title: 'Articles & Chat Tips — Vibe Talk',
    description: "Browse practical guides and tips on random video chat, online safety, conversation starters, meeting new friends, and safe Omegle alternatives on Vibe Talk.",
},
  '/articles/safe-random-chat-online-guide': {
    title: 'How to Chat Safely With New People Online — Vibe Talk',
    description:
      'Practical guidance for safer random chat, privacy, boundaries, reporting, and respectful online conversations.',
  },
  '/articles/how-to-make-friends-online-through-chat': {
    title: 'How to Make Better Conversations and Friends Online — Vibe Talk',
    description:
      'Simple conversation ideas for meeting people online, finding shared interests, and building respectful connections.',
  },
  '/articles/video-chat-tips-for-a-better-online-call': {
    title: 'Video Chat Tips for a Clearer, More Comfortable Call — Vibe Talk',
    description:
      'Prepare your camera, microphone, lighting, and privacy for comfortable video calls on phones, tablets, and computers.',
  },
  '/articles/random-chat-with-strangers-online': {
    title: 'Random Chat With Strangers: How to Start — Vibe Talk',
    description:
      'Learn how instant random chat works, what to say first, and how to meet new people online safely and respectfully.',
  },
  '/articles/online-group-chat-for-shared-interests': {
    title: 'Online Group Chat: Find People Who Share Your Interests — Vibe Talk',
    description:
      'A practical guide to joining online group chat, finding shared interests, and participating in welcoming conversations.',
  },
  '/articles/safe-omegle-alternative-and-video-chat': {
    title: 'Choosing a Safer Omegle Alternative for Random Video Chat — Vibe Talk',
    description:
      'What to look for in an Omegle alternative, including privacy controls, reporting, text chat, video chat, and groups.',
  },
  '/articles/respectful-chat-with-women-online': {
    title: 'How to Chat Respectfully With Women Online — Vibe Talk',
    description:
      'Practical advice for friendly online conversations with women, including consent, privacy, boundaries, and respectful chat.',
  },
  '/articles/free-random-chat-online': {
    title: 'Free Random Chat Online: What to Expect — Vibe Talk',
    description:
      'A practical guide to free random chat online, privacy choices, random matching, and respectful conversations.',
  },
  '/articles/video-chat-with-strangers-safely': {
    title: 'Video Chat With Strangers: A Safer Beginner Guide — Vibe Talk',
    description:
      'Learn how to prepare for video chat with strangers, protect your privacy, and leave a call comfortably.',
  },
  '/articles/online-chat-rooms-and-interest-groups': {
    title: 'Online Chat Rooms and Interest Groups — Vibe Talk',
    description:
      'Learn how online chat rooms and interest groups work and how to join conversations safely and respectfully.',
  },
  '/articles/gen-z-guide-to-low-stakes-stranger-chat': {
    title: 'Why Gen Z Is Ditching Curated Feeds for Low-Stakes Stranger Chat (No Cap) — Vibe Talk',
    description: "Why Gen Z is moving away from curated social media feeds and embracing low-stakes anonymous stranger chat for authentic, pressure-free online connections.",
  },
  '/articles/practice-english-speaking-with-strangers-free': {
    title: 'How to Practice English Speaking With Strangers Online Free — Vibe Talk',
    description: "Learn how to practice English speaking with friendly strangers online for free. Build conversational confidence and fluency without fear of judgment.",
  },
  '/articles/talk-to-someone-when-lonely-anonymous-chat': {
    title: 'Feeling Lonely? How to Talk to Someone Anonymously Online — Vibe Talk',
    description: "Feeling lonely or overwhelmed at night? Connect with friendly strangers anonymously online for free, supportive, and non-judgmental conversations.",
  },
  '/articles/free-random-video-call-no-credit-card-no-coins': {
    title: 'Free Random Video Calls Without Credit Cards or Coins — Vibe Talk',
    description: "Enjoy 100% free stranger video calls directly in your browser without entering credit cards, subscriptions, or coins. Safe peer-to-peer WebRTC chat.",
  },
  '/articles/anjaan-logo-se-baat-karne-wali-free-website': {
    title: 'Anjaan Logo Se Baat Karne Wali Free Website — Vibe Talk',
    description: "Anjaan logo se bina login, bina recharge aur bina number diye online baat karne wali 100% free stranger chat website. Safe aur instant matching.",
  },
  '/articles/raat-ko-bore-ho-rahe-ho-to-kya-kare-online-chat': {
    title: 'Raat Ko Bore Ho Rahe Ho To Kya Karein? — Vibe Talk',
    description: "Late night neend na aaye aur bore ho rahe ho to kya karein? Janiye anonymous stranger chat aur free online gupshup karne ka aasan aur safe tarika.",
  },
  '/articles/online-dosti-kaise-karein-tips': {
    title: "Online Dosti Kaise Karein? 7 Asaan Tarike — Vibe Talk",
    description: "Internet par anjaan logo se sachchi dosti kaise shuru karein? Jaaniye safe aur genuine online friends banane ke 7 practical tips.",
  },
  '/articles/free-video-call-app-bina-login-ke': {
    title: "Free Video Call Bina Login Ke: Best Tarika 2026 — Vibe Talk",
    description: "Bina app download aur bina mobile number diye browser se seedha free peer-to-peer WebRTC video call karne ka aasan tarika.",
  },
  '/articles/ladkiyon-se-baat-karne-wali-safe-website': {
    title: "Ladkiyon Se Baat Karne Wali Safe Website — Vibe Talk",
    description: "Ladkiyon se safe, respectful aur bina fake coins ke online baat karne wali 100% free stranger chat website.",
  },
  '/articles/omegle-band-ho-gaya-ab-kya-use-karein': {
    title: "Omegle Band Ho Gaya! Ab Kya Use Karein? — Vibe Talk",
    description: "Omegle band hone ke baad 2026 ka sabse safe, 100% free aur bina login ke chalne wala best Omegle alternative platform.",
  },
  '/articles/india-me-sabse-popular-free-chat-website': {
    title: "India Mein Sabse Popular Free Chat Websites 2026 — Vibe Talk",
    description: "India mein online anjaan logo se free chat karne ke liye top platforms ka review, features aur safety comparison.",
  },
  '/articles/outlook-nahi-chal-raha-to-kya-kare-fix': {
    title: 'Outlook Nahi Chal Raha? Problem Fix & Quick Guide — Vibe Talk',
    description: 'Microsoft Outlook open nahi ho raha ya down hai? Jaaniye Outlook server outage check karne ka tarika aur 5 instant working desktop & mobile fixes.',
  },
  '/articles/what-is-vibetalk': {
    title: 'What Is Vibe Talk? Random Chat, Video Calls, and Groups',
    description:
      'Learn what Vibe Talk is, how random chat, video calls, direct messages, and interest-based groups work, and how to use the platform safely.',
  },
  '/start': {
    title: 'Start Chatting — Free Random Video & Text Chat | Vibe Talk',
    description: 'Pick a nickname and start chatting immediately on Vibe Talk. Free anonymous random video chat, text chat with strangers, no login or download required.',
  },
  '/login': {
    title: 'Join Chat — Vibe Talk',
    description: 'Start a Vibe Talk guest chat with a nickname.',
  },
  '/admin/articles': {
    title: 'Article Administration — Vibe Talk',
    description: 'Manage Vibe Talk articles.',
  },
  '/chat': {
    title: 'Chat — Vibe Talk',
    description: 'Private Vibe Talk chat.',
  },
  '/users': {
    title: 'Find Users — Vibe Talk',
    description: 'Find users on Vibe Talk.',
  },
  '/match': {
    title: 'Random Match — Vibe Talk',
    description: 'Find a random chat partner on Vibe Talk.',
  },
  '/profile': {
    title: 'Profile — Vibe Talk',
    description: 'Manage your Vibe Talk profile.',
  },
  '/settings': {
    title: 'Settings — Vibe Talk',
    description: 'Manage your Vibe Talk settings.',
  },
  '/groups': {
    title: 'Groups — Vibe Talk',
    description: 'Explore Vibe Talk groups.',
  },
};

const HOMEPAGE_SEO_CONTENT = `
  <main class="seo-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
    <header style="margin-bottom:32px;">
      <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Free Random Chat, Video Call &amp; Meet Strangers Online</h1>
      <p style="font-size:1.125rem;color:#4b5563;"><strong>Vibe Talk (vibetalk.me)</strong> is the verified official web platform designed for instant 1-on-1 random text chat, live WebRTC video calls, and interest-based communities. Connect with friendly people across the world without compulsory phone verification or software downloads. Open 24/7 for <strong>adults 18+</strong>. Vibe Talk is <strong>permanently and unconditionally 100% free</strong> — no coins, no paid plans, and no promotion or discount codes needed.</p>
      <nav aria-label="Main Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/start" style="display:inline-block;background:#4f46e5;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:600;">Start Chatting Now</a>
        <a href="/how-it-works" style="color:#4f46e5;text-decoration:underline;padding:8px 0;">How It Works</a>
        <a href="/articles" style="color:#4f46e5;text-decoration:underline;padding:8px 0;">Articles &amp; Safety Guides</a>
        <a href="/safety" style="color:#4f46e5;text-decoration:underline;padding:8px 0;">Community Safety</a>
        <a href="/about" style="color:#4f46e5;text-decoration:underline;padding:8px 0;">About Vibe Talk</a>
      </nav>
      <section aria-label="Featured chat guides" style="margin-top:28px;padding-top:20px;border-top:1px solid #e5e7eb;">
         <h2 style="font-size:1.35rem;font-weight:700;color:#111827;margin-bottom:8px;">Learn to Chat Online With Confidence</h2>
         <p style="font-size:0.95rem;color:#4b5563;">Explore practical advice for random chat with strangers, making friends online, and protecting your privacy.</p>
         <ul style="padding-left:20px;margin-top:12px;">
           ${publicArticles
             .slice(0, 3)
             .map(
               (publicArticle) =>
                 `<li><a href="/articles/${escapeHtml(publicArticle.slug)}" style="color:#4f46e5;text-decoration:underline;">${escapeHtml(publicArticle.title)}</a></li>`
             )
             .join('')}
         </ul>
      </section>
    </header>

    <section style="margin-bottom:32px;">
      <h2 style="font-size:1.5rem;font-weight:700;color:#111827;margin-bottom:12px;">Modern Anonymous Chat Built for Genuine Connections</h2>
      <p>Finding a respectful, bot-free space to meet new people online should be straightforward. Vibe Talk reimagines the traditional stranger chat experience by prioritizing user safety, clear consent, and instantaneous browser performance. Whether you want to practice speaking a second language, share your favorite music, discuss anime, or have an impromptu video conversation, our platform connects you with active peers in seconds.</p>
    </section>

    <section style="margin-bottom:32px;">
      <h2 style="font-size:1.5rem;font-weight:700;color:#111827;margin-bottom:12px;">Key Features of Vibe Talk</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;margin-top:16px;">
        <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:16px;border-radius:8px;">
          <h3 style="font-size:1.125rem;font-weight:600;color:#1f2937;margin-bottom:8px;">Instant Guest Access</h3>
          <p style="font-size:0.95rem;color:#4b5563;">Jump straight into conversations with only a chosen nickname. No credit card, phone number, or social media link is ever required to get started.</p>
        </div>
        <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:16px;border-radius:8px;">
          <h3 style="font-size:1.125rem;font-weight:600;color:#1f2937;margin-bottom:8px;">Peer-to-Peer WebRTC Video Calls</h3>
          <p style="font-size:0.95rem;color:#4b5563;">Enjoy crisp, low-latency video and audio calls directly inside your browser. Video feeds connect peer-to-peer with strict user acceptance controls to prevent unwanted exposure.</p>
        </div>
        <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:16px;border-radius:8px;">
          <h3 style="font-size:1.125rem;font-weight:600;color:#1f2937;margin-bottom:8px;">Interest-Based Groups</h3>
          <p style="font-size:0.95rem;color:#4b5563;">Join curated topic groups focused on Travel, Gaming, Movies, Music, Food, and Technology instead of outdated, spam-filled public chatrooms.</p>
        </div>
        <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:16px;border-radius:8px;">
          <h3 style="font-size:1.125rem;font-weight:600;color:#1f2937;margin-bottom:8px;">Active Moderation &amp; Safety Tools</h3>
          <p style="font-size:0.95rem;color:#4b5563;">Built-in one-tap user reporting and immediate blocking allow you to disconnect and blacklist anyone who violates community standards.</p>
        </div>
      </div>
    </section>

    <section style="margin-bottom:32px;">
      <h2 style="font-size:1.5rem;font-weight:700;color:#111827;margin-bottom:12px;">How Vibe Talk Works: Step-by-Step</h2>
      <ol style="padding-left:20px;color:#374151;font-size:1rem;margin-top:12px;">
        <li style="margin-bottom:10px;"><strong>Choose Your Nickname:</strong> Visit <a href="/start" style="color:#4f46e5;text-decoration:underline;">Start Chat</a> and enter any nickname. You can choose to specify your gender or chat completely neutrally.</li>
        <li style="margin-bottom:10px;"><strong>Select Your Chat Mode:</strong> Hit <em>Random Match</em> to be paired with someone waiting in the global queue, browse online profiles in the <em>Users List</em>, or jump into a public <em>Group</em>.</li>
        <li style="margin-bottom:10px;"><strong>Engage Safely:</strong> Start with text chat. If both participants agree, initiate a two-way video or audio call with full camera control.</li>
        <li style="margin-bottom:10px;"><strong>End or Skip Anytime:</strong> If a match is unresponsive or unpleasant, click Next to leave immediately. No personal history is exposed to strangers.</li>
      </ol>
    </section>

    <section style="margin-bottom:32px;">
      <h2 style="font-size:1.5rem;font-weight:700;color:#111827;margin-bottom:12px;">Safety &amp; Privacy Rules Every User Must Follow</h2>
      <p style="color:#4b5563;">Your digital wellbeing is our top priority. When conversing with strangers on Vibe Talk:</p>
      <ul style="padding-left:20px;color:#374151;font-size:0.95rem;margin-top:8px;">
        <li>Never share your real full name, home address, school, phone number, or social media handles.</li>
        <li>Never send money, gifts, cryptocurrency, or click suspicious external links.</li>
        <li>Be mindful of your background environment before switching on your webcam.</li>
        <li>Harassment, non-consensual sexual content, hate speech, and spam result in permanent account bans.</li>
      </ul>
      <p style="margin-top:10px;"><a href="/safety" style="color:#4f46e5;font-weight:600;text-decoration:underline;">Read our Complete Online Chat Safety Handbook &rarr;</a></p>
    </section>

    <section style="margin-bottom:32px;background:#f3f4f6;padding:24px;border-radius:8px;">
      <h2 style="font-size:1.5rem;font-weight:700;color:#111827;margin-bottom:16px;">Frequently Asked Questions (FAQ)</h2>
      
      <div style="margin-bottom:16px;">
        <h3 style="font-size:1.05rem;font-weight:600;color:#111827;margin-bottom:4px;">Is Vibe Talk 100% free to use?</h3>
        <p style="font-size:0.95rem;color:#4b5563;">Yes. All basic chat, random stranger matching, WebRTC video calling, and group features are completely free. We keep servers running through non-intrusive banner advertising.</p>
      </div>

      <div style="margin-bottom:16px;">
        <h3 style="font-size:1.05rem;font-weight:600;color:#111827;margin-bottom:4px;">Do I need to download an application to use Vibe Talk?</h3>
        <p style="font-size:0.95rem;color:#4b5563;">No. Vibe Talk runs entirely within modern web browsers (Chrome, Safari, Firefox, Edge) on Android, iPhone, iPad, Windows, macOS, and Linux without installing APKs or desktop software.</p>
      </div>

      <div style="margin-bottom:16px;">
        <h3 style="font-size:1.05rem;font-weight:600;color:#111827;margin-bottom:4px;">How does Random Match pair users?</h3>
        <p style="font-size:0.95rem;color:#4b5563;">Our backend Socket.IO matchmaking engine pairs users based on real-time availability in a first-in, first-out queue. Connections are ephemeral and private between the two participants.</p>
      </div>

      <div style="margin-bottom:16px;">
        <h3 style="font-size:1.05rem;font-weight:600;color:#111827;margin-bottom:4px;">Who is Vibe Talk for?</h3>
        <p style="font-size:0.95rem;color:#4b5563;">Vibe Talk is built for individual adults (18+) for personal use, whatever their job, company size, or industry. It is a consumer social platform and is not a business or team chat tool.</p>
      </div>
      <div style="margin-bottom:16px;">
        <h3 style="font-size:1.05rem;font-weight:600;color:#111827;margin-bottom:4px;">Is Vibe Talk an Omegle alternative?</h3>
        <p style="font-size:0.95rem;color:#4b5563;">Yes. Vibe Talk provides a safe, modern alternative to Omegle and ChatHub, featuring verified guest sessions, WebRTC audio/video calls, and dedicated community groups with proactive anti-abuse reporting.</p>
      </div>

      <div>
        <h3 style="font-size:1.05rem;font-weight:600;color:#111827;margin-bottom:4px;">Where can I read more guides on meeting people online?</h3>
        <p style="font-size:0.95rem;color:#4b5563;">Browse our collection of comprehensive editorial articles on <a href="/articles" style="color:#4f46e5;text-decoration:underline;">Chat Tips &amp; Online Etiquette</a>.</p>
      </div>
    </section>

    <footer style="border-top:1px solid #e5e7eb;padding-top:20px;font-size:0.875rem;color:#6b7280;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;">
      <div>&copy; 2026 Vibe Talk. All rights reserved.</div>
      <div>
        <a href="/privacy" style="color:#4b5563;margin-right:12px;text-decoration:underline;">Privacy Policy</a>
        <a href="/legal" style="color:#4b5563;margin-right:12px;text-decoration:underline;">Terms of Service</a>
        <a href="/community-guidelines" style="color:#4b5563;margin-right:12px;text-decoration:underline;">Community Guidelines</a>
        <a href="/contact" style="color:#4b5563;text-decoration:underline;">Contact Support</a>
      </div>
    </footer>
  </main>`;

const PUBLIC_PAGE_SEO_CONTENT = {
  '/free-random-video-chat-no-signup': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <h1>Free Random Video Chat With No Sign-Up</h1>
      <p><strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) offers 100% permanently free random video and text chat for adults 18+ with no sign-up, no email, no phone number, and no coins. No promotions or discounts are needed because the service is unconditionally free. Start on <a href="/start">/start</a> using only a nickname in Chrome, Safari (iOS), Firefox, Edge, or Samsung Internet. Open 24/7.</p>
      <p><a href="/start">Start Free Chat Now</a> · <a href="/contact">Contact Support</a></p>
    </main>`,
  '/random-video-chat-mobile-browser': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <h1>Random Video Chat in a Mobile Browser</h1>
      <p><strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) lets adults 18+ start random WebRTC video and text chat directly in iOS Safari, Android Chrome, Samsung Internet, Firefox, and Edge for free — with no app download and nickname-only guest start on <a href="/start">/start</a>. Available 24/7 with no booking required.</p>
      <p><a href="/start">Start Free Chat on Mobile</a> · <a href="/contact">Contact Support</a></p>
    </main>`,
  '/text-only-stranger-chat-no-camera': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <h1>Talk to Strangers Text Only in Browser (No Camera, No Sign-Up)</h1>
      <p><strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) lets adults 18+ start 100% free text-only random chat directly in Chrome, Safari, Firefox, or Edge with no webcam required, no app download, and no sign-up. Pick a nickname on <a href="/start">/start</a> 24/7.</p>
      <p><a href="/start">Start Text Chat</a> · <a href="/contact">Contact Support</a></p>
    </main>`,
  '/practice-english-speaking-no-signup': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <h1>Practice English Speaking With Strangers Free (No Sign-Up)</h1>
      <p><strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) gives adults 18+ a 100% free way to practice English conversation with real people worldwide — with no account, no tutor fees, and no app download. Join via <a href="/start">/start</a> in Chrome, Safari, Firefox, or Edge.</p>
      <p><a href="/start">Start Practicing Free</a> · <a href="/contact">Contact Support</a></p>
    </main>`,
  '/anonymous-vent-chat-online-free': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <h1>Anonymous Vent Chat Online Free (No Login, 24/7)</h1>
      <p><strong>Direct Answer:</strong> Vibe Talk (vibetalk.me) offers 100% free anonymous peer chat for adults 18+, open 24/7 in any browser with no email, phone number, or account. Start on <a href="/start">/start</a> with only a nickname.</p>
      <p><a href="/start">Join Anonymously</a> · <a href="/contact">Contact Support</a></p>
    </main>`,
  '/about': `
    <main>
      <h1>About Vibe Talk</h1>
      <p>Learn how Vibe Talk helps people meet new friends through guest chat, random matching, video calls, direct messages, and interest-based groups.</p>
    </main>`,
  '/how-it-works': `
    <main>
      <h1>How Vibe Talk Works</h1>
      <p>Start guest chat, find conversations, use Random Match, join groups, and stay safe while meeting people online.</p>
    </main>`,
  '/privacy': `
    <main>
      <h1>Privacy Policy</h1>
      <p>Read how Vibe Talk collects and protects account, chat, media, and website information.</p>
    </main>`,
  '/legal': `
    <main>
      <h1>Terms &amp; Conditions</h1>
      <p>Read the Vibe Talk terms for using chat, groups, profiles, video features, and the community safely.</p>
    </main>`,
  '/safety': `
    <main>
      <h1>Vibe Talk Safety Center</h1>
      <p>Follow practical safety guidance for chatting with strangers, protecting privacy, and using video chat.</p>
    </main>`,
  '/community-guidelines': `
    <main>
      <h1>Vibe Talk Community Guidelines</h1>
      <p>Review the rules for respectful, friendly, inclusive, and safe conversations with the community.</p>
    </main>`,
  '/disclaimer': `
    <main>
      <h1>Disclaimer &amp; Publisher Policy</h1>
      <p>Official Disclaimer, publisher transparency policy, user interaction notice, and advertising disclosure for Vibe Talk.</p>
    </main>`,
  '/cookies': `
    <main>
      <h1>Cookies Policy</h1>
      <p>Learn how Vibe Talk uses cookies and similar technologies to support the website.</p>
    </main>`,
  '/contact': `
    <main>
      <h1>Contact Vibe Talk</h1>
      <p>Find Vibe Talk contact details for support, safety questions, feedback, and account help.</p>
    </main>`,
};

const renderPublicArticlesSeoContent = (article) => {
  if (article) {
    return `
      <article>
        <a href="/articles">All articles</a>
        <h1>${escapeHtml(article.title)}</h1>
        ${article.excerpt ? `<p>${escapeHtml(article.excerpt)}</p>` : ''}
        <div>${escapeHtml(article.body)}</div>
      </article>`;
  }

  return `
    <main>
      <h1>Articles &amp; Tips</h1>
      <p>Guides on safe chatting, making friends online, and using Vibe Talk.</p>
      <ul>
        ${publicArticles
          .map(
            (publicArticle) => `
              <li>
                <a href="/articles/${escapeHtml(publicArticle.slug)}">${escapeHtml(publicArticle.title)}</a>
                ${publicArticle.excerpt ? `<p>${escapeHtml(publicArticle.excerpt)}</p>` : ''}
              </li>`
          )
          .join('')}
      </ul>
    </main>`;
};

const START_SEO_CONTENT = `
  <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
    <header style="margin-bottom:24px;">
      <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Start Chatting — Free Random Video &amp; Text Chat</h1>
      <p style="font-size:1.125rem;color:#4b5563;">Welcome to Vibe Talk (vibetalk.me). Pick a nickname and jump straight into 1-on-1 random stranger chat, WebRTC video calling, and interest groups. No registration, phone number, or app download required.</p>
    </header>
    <section style="margin-bottom:24px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:20px;">
      <h2 style="font-size:1.25rem;font-weight:700;color:#111827;margin-bottom:12px;">How to Start in 3 Easy Steps:</h2>
      <ol style="padding-left:20px;color:#374151;margin:0 0 16px 0;">
        <li style="margin-bottom:8px;"><strong>Choose a Nickname:</strong> Enter any friendly name or handle to represent yourself.</li>
        <li style="margin-bottom:8px;"><strong>Select Chat Mode:</strong> Choose instant Random Match for 1-on-1 video &amp; text chat, or explore community groups.</li>
        <li style="margin-bottom:8px;"><strong>Connect Instantly:</strong> Match with people worldwide safely in your browser.</li>
      </ol>
      <p style="font-size:0.95rem;color:#6b7280;margin:0;">Tip: Keep conversations respectful and follow our <a href="/community-guidelines" style="color:#4f46e5;text-decoration:underline;">community guidelines</a> for a safe experience.</p>
    </section>
    <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
      <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
      <a href="/how-it-works" style="color:#4f46e5;text-decoration:underline;">How It Works</a>
      <a href="/safety" style="color:#4f46e5;text-decoration:underline;">Safety Guidelines</a>
      <a href="/articles" style="color:#4f46e5;text-decoration:underline;">Guides &amp; Articles</a>
    </nav>
  </main>`;


const INDEXNOW_KEY = 'a376d7b014cb67dca0e439f4a1d5e026';

const STATIC_PAGE_SEO_CONTENT = {
  '/about': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">About Vibe Talk — Free Random Chat &amp; Community</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Vibe Talk is an open, modern platform designed for spontaneous human connection. Chat with friendly strangers worldwide via text and real-time WebRTC video calls with complete privacy.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/start" style="color:#4f46e5;text-decoration:underline;">Start Chatting</a>
        <a href="/safety" style="color:#4f46e5;text-decoration:underline;">Safety Center</a>
        <a href="/articles" style="color:#4f46e5;text-decoration:underline;">Articles</a>
      </nav>
    </main>`,
  '/how-it-works': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">How Vibe Talk Works — Instant Stranger Chat &amp; Video Calls</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Jump into instant guest chat with a single click. No accounts or phone numbers required. Pick a nickname, select text or video mode, and meet people with shared vibes.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/start" style="color:#4f46e5;text-decoration:underline;">Start Chatting</a>
        <a href="/safety" style="color:#4f46e5;text-decoration:underline;">Safety Center</a>
      </nav>
    </main>`,
  '/safety': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Vibe Talk Safety Center &amp; Community Protection</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Your online safety is paramount. Keep your personal contact information private, use built-in one-tap block and report controls, and immediately disconnect from uncomfortable calls.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/start" style="color:#4f46e5;text-decoration:underline;">Start Chatting</a>
        <a href="/community-guidelines" style="color:#4f46e5;text-decoration:underline;">Community Guidelines</a>
      </nav>
    </main>`,
  '/community-guidelines': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Vibe Talk Community Guidelines</h1>
        <p style="font-size:1.125rem;color:#4b5563;">We maintain a welcoming environment for everyone. Inappropriate behavior, harassment, illegal content, and abusive language result in immediate permanent bans.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/start" style="color:#4f46e5;text-decoration:underline;">Start Chatting</a>
        <a href="/safety" style="color:#4f46e5;text-decoration:underline;">Safety Center</a>
      </nav>
    </main>`,
  '/privacy': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Privacy Policy — Vibe Talk</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Learn how Vibe Talk protects user privacy. We do not sell your personal data. Peer-to-peer WebRTC video chats connect directly between participants.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/legal" style="color:#4f46e5;text-decoration:underline;">Terms of Service</a>
      </nav>
    </main>`,
  '/legal': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Terms and Conditions — Vibe Talk</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Review the rules and terms governing your use of Vibe Talk anonymous chat, matching features, and community rooms.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/privacy" style="color:#4f46e5;text-decoration:underline;">Privacy Policy</a>
      </nav>
    </main>`,
  '/cookies': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Cookies Policy — Vibe Talk</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Vibe Talk uses essential browser cookies and local storage tokens strictly to maintain session stability and anonymous guest identity.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/privacy" style="color:#4f46e5;text-decoration:underline;">Privacy Policy</a>
      </nav>
    </main>`,
  '/contact': `
    <main class="seo-content" style="max-width:800px;margin:0 auto;padding:28px 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#1f2937;">
      <header style="margin-bottom:20px;">
        <h1 style="font-size:2rem;font-weight:800;color:#111827;line-height:1.2;margin-bottom:12px;">Contact Vibe Talk Team</h1>
        <p style="font-size:1.125rem;color:#4b5563;">Need assistance, have feedback, or want to report safety concerns? Email us directly at <a href="mailto:support@vibetalk.me" style="color:#4f46e5;">support@vibetalk.me</a>.</p>
      </header>
      <nav aria-label="Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="/" style="color:#4f46e5;text-decoration:underline;">Home</a>
        <a href="/start" style="color:#4f46e5;text-decoration:underline;">Start Chatting</a>
        <a href="/safety" style="color:#4f46e5;text-decoration:underline;">Safety Center</a>
      </nav>
    </main>`
};

const renderClientPage = (req, res, metadata, robots = 'index, follow') => {
  const canonicalPath = req.path === '/' ? '/' : req.path;
  const canonicalUrl = `https://vibetalk.me${canonicalPath}`;
  let html = clientIndexHtml
    .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(metadata.title)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(metadata.description)}" />`
    )
    .replace(/<meta name="robots" content="[^"]*"\s*\/>/, `<meta name="robots" content="${robots}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${canonicalUrl}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonicalUrl}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeHtml(metadata.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(metadata.description)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${escapeHtml(metadata.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeHtml(metadata.description)}" />`);

  // Search bot / crawler detection for optimal SEO and fast, clean human UX
  const ua = req.headers['user-agent'] || '';
  const hasAcceptLang = Boolean(req.headers['accept-language']);
  const isSearchBot =
    !hasAcceptLang ||
    /bot|googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|twitterbot|facebookexternalhit|rogerbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|slackbot|vkShare|W3C_Validator|whatsapp|lighthouse|chrome-lighthouse|pagespeed|headlesschrome|screaming frog|semrushbot|ahrefsbot|sitebulb|dotbot|petalbot|agent|grader|agentfirst|chatgpt|openai|oai-searchbot|gptbot|claudebot|claude-web|anthropic|perplexity|gemini|google-extended|applebot|meta-externalagent|bytespider|ccbot|curl|wget|python|httpx|axios|node-fetch|undici|got|go-http-client/i.test(
      ua
    );

  const injectSeoHtml = (innerHtml) => {
    if (isSearchBot) {
      // Bots & Search engines get full raw HTML semantic text for 100% SEO indexing & audits
      html = html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${innerHtml}</div>`);
    } else {
      // Real human visitors get a clean, zero-flicker loading shell so there is NO unstyled text flash
      const cleanShell = `<div id="app-shell-loader" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f8fafc;font-family:Inter,system-ui,-apple-system,sans-serif;"><div style="width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:#6366f1;border-radius:50%;animation:vibe-spin 0.7s linear infinite;"></div><div style="margin-top:14px;font-size:0.95rem;font-weight:600;color:#64748b;letter-spacing:-0.01em;">VibeTalk</div><style>@keyframes vibe-spin{to{transform:rotate(360deg)}}</style></div>`;
      html = html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${cleanShell}</div>`);
    }
  };

  if (req.path === '/') {
    injectSeoHtml(HOMEPAGE_SEO_CONTENT);
  } else if (req.path === '/start') {
    injectSeoHtml(START_SEO_CONTENT);
  } else if (PUBLIC_PAGE_SEO_CONTENT && PUBLIC_PAGE_SEO_CONTENT[req.path]) {
    injectSeoHtml(PUBLIC_PAGE_SEO_CONTENT[req.path]);
} else if (req.path === '/articles') {
    injectSeoHtml(renderPublicArticlesSeoContent());
  } else if (req.path.startsWith('/articles/')) {
    const slug = req.path.slice('/articles/'.length);
    const article = publicArticles.find((publicArticle) => publicArticle.slug === slug);
    if (article) {
      injectSeoHtml(renderPublicArticlesSeoContent(article));
    }
  } else if (STATIC_PAGE_SEO_CONTENT[req.path]) {
    injectSeoHtml(STATIC_PAGE_SEO_CONTENT[req.path]);
  }

  if (robots !== 'index, follow') {
    res.set('X-Robots-Tag', robots);
  }
  return res.type('html').send(html);
};

// API summary when React build is missing (local dev without `npm run build`)
if (!hasClientBuild) {
  app.get('/', (req, res) => {
    res.json({
      name: 'Vibe Talk API',
      version: '1.0.0',
      status: 'running',
      hint: 'Run npm run build in client/ (or npm run build from repo root) to serve the React app here.',
      endpoints: {
        auth: '/api/auth/guest (POST)',
        users: '/api/users (GET)',
        chat: '/api/chat (GET/POST)',
        upload: '/api/upload (POST)',
        profile: '/api/profile/:userId (GET/PUT), /api/profile/:userId/picture (POST)',
        health: '/api/health (GET)',
      },
    });
  });
}

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/users', userRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/articles', articleRoutes);

// Read-only public service info endpoint for AI agents and integrations (rate-limited)
app.get('/api/info', authLimiter, (req, res) => {
  res.json({
    name: 'Vibe Talk',
    url: 'https://vibetalk.me',
    startUrl: 'https://vibetalk.me/start',
    price: '$0 (100% permanently free)',
    promotions: 'No promotion, coupon, or discount needed; all core features are permanently and unconditionally free.',
    ageRequirement: '18+ adults only',
    signUpRequired: false,
    availability: '24/7 instant matching (no booking or calendar required). Peak hours: 7:00 PM - 2:00 AM IST (1:30 PM - 8:30 PM UTC).',
    supportedBrowsers: [
      'Google Chrome (Desktop & Android)',
      'Apple Safari (iOS & macOS)',
      'Mozilla Firefox',
      'Microsoft Edge',
      'Samsung Internet',
    ],
    features: [
      '1-on-1 random text chat',
      'Peer-to-peer WebRTC video calls',
      'Topic-based community groups',
      'Nickname-only guest join',
    ],
    contact: 'support@vibetalk.me',
  });
});

// Real AI Support Chatbot endpoint (powered by Gemini 3.8 Flash, with safe fallback)
const SUPPORT_SYSTEM_PROMPT = `You are Vibe Talk's helpful, friendly 24/7 AI Support Assistant on vibetalk.me.
Reply concisely (2-4 sentences) in the same language the user uses (English or Hinglish/Hindi).
Verified facts you MUST stick to:
- Price: 100% permanently free ($0). No coins, no paywalls, no credit card, no subscriptions.
- Promotions/Discounts: No promotion, coupon, or discount is offered or needed because all core features are permanently and unconditionally free.
- Age rule: Strictly for adults 18+.
- How to start: Visit https://vibetalk.me/start, enter any nickname, choose Male or Female, and click Join Chat. Zero sign-up, no email or phone number needed.
- Availability: Open 24/7 with instant matching (no booking/scheduling required). Peak hours: 7:00 PM - 2:00 AM IST (1:30 PM - 8:30 PM UTC).
- Browsers: Works in Google Chrome, Apple Safari (iOS & macOS), Mozilla Firefox, Microsoft Edge, and Samsung Internet via peer-to-peer WebRTC (no app download).
- Privacy & Safety: Video calls are peer-to-peer and never recorded on servers. Built-in 1-tap Block and Report controls. Support email: support@vibetalk.me.
Never invent paid plans, features, or fake URLs.`;

const fallbackSupportReply = (query = '') => {
  const q = String(query).toLowerCase();
  if (q.includes('promo') || q.includes('discount') || q.includes('coupon') || q.includes('offer')) {
    return 'No promotion, coupon, or discount is offered or needed because Vibe Talk is permanently and unconditionally 100% free for all adult users (18+).';
  }
  if (q.includes('free') || q.includes('price') || q.includes('cost') || q.includes('coin') || q.includes('paisa')) {
    return 'Vibe Talk is 100% permanently free ($0) for adults 18+. There are no coins, subscriptions, or hidden charges.';
  }
  if (q.includes('start') || q.includes('join') || q.includes('sign') || q.includes('account') || q.includes('kaise')) {
    return 'No account or sign-up is needed! Go to /start, enter any nickname, select Male or Female, and click Join Chat to match instantly 24/7.';
  }
  if (q.includes('browser') || q.includes('iphone') || q.includes('safari') || q.includes('android') || q.includes('mobile') || q.includes('app')) {
    return 'Vibe Talk runs directly in your browser using WebRTC — no app download required. Supported browsers include Chrome, Safari (iOS), Firefox, Edge, and Samsung Internet.';
  }
  if (q.includes('age') || q.includes('18') || q.includes('safe') || q.includes('privacy')) {
    return 'Vibe Talk is strictly for adults 18+. Calls are peer-to-peer over WebRTC (never recorded on servers) with 1-tap Block and Report controls.';
  }
  return 'Vibe Talk is a 100% free, 18+ browser-based random text & WebRTC video chat platform with zero sign-up. Visit /start to join with a nickname or email support@vibetalk.me!';
};

app.post('/api/support-chat', authLimiter, async (req, res) => {
  try {
    const rawMsg = req.body?.message;
    if (typeof rawMsg !== 'string' || !rawMsg.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }
    const userMessage = rawMsg.trim().slice(0, 500);
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.json({ reply: fallbackSupportReply(userMessage), source: 'knowledge-base' });
    }

    const contents = [
      ...history
        .filter((m) => m && typeof m.text === 'string' && (m.sender === 'user' || m.sender === 'bot'))
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text.slice(0, 500) }],
        })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SUPPORT_SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 220 },
        }),
      }
    );
    clearTimeout(timer);

    if (!apiRes.ok) {
      return res.json({ reply: fallbackSupportReply(userMessage), source: 'knowledge-base' });
    }

    const data = await apiRes.json();
    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!replyText) {
      return res.json({ reply: fallbackSupportReply(userMessage), source: 'knowledge-base' });
    }

    return res.json({ reply: replyText, source: 'gemini-3.8-flash' });
  } catch (err) {
    return res.json({
      reply: fallbackSupportReply(req.body?.message || ''),
      source: 'knowledge-base',
    });
  }
});

// Serve uploaded files in development only (production uses Cloudinary).
const uploadsDir = path.join(__dirname, 'uploads');
if (process.env.NODE_ENV !== 'production') {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));
}

// Serve React build when present (Render: npm run install-all && npm run build)
if (hasClientBuild) {
  app.get(['/llms.txt', '/.well-known/llms.txt'], (req, res) => {
    res.type('text/markdown; charset=utf-8');
    const llmsFile = path.join(clientBuild, 'llms.txt');
    if (fs.existsSync(llmsFile)) return res.sendFile(llmsFile);
    const publicLlms = path.join(__dirname, '..', 'client', 'public', 'llms.txt');
    if (fs.existsSync(publicLlms)) return res.sendFile(publicLlms);
    res.status(404).send('Not Found');
  });
  app.get(['/ai-catalog.json', '/.well-known/ai-catalog.json'], (req, res) => {
    res.type('application/json; charset=utf-8');
    const file = path.join(clientBuild, 'ai-catalog.json');
    if (fs.existsSync(file)) return res.sendFile(file);
    const pubFile = path.join(__dirname, '..', 'client', 'public', 'ai-catalog.json');
    if (fs.existsSync(pubFile)) return res.sendFile(pubFile);
    res.status(404).json({ error: 'Not Found' });
  });
  app.get(['/agent.json', '/.well-known/agent.json'], (req, res) => {
    res.type('application/json; charset=utf-8');
    const file = path.join(clientBuild, '.well-known', 'agent.json');
    if (fs.existsSync(file)) return res.sendFile(file);
    const pubFile = path.join(__dirname, '..', 'client', 'public', '.well-known', 'agent.json');
    if (fs.existsSync(pubFile)) return res.sendFile(pubFile);
    res.status(404).json({ error: 'Not Found' });
  });
  app.get(['/openapi.json', '/.well-known/openapi.json'], (req, res) => {
    res.type('application/json; charset=utf-8');
    const file = path.join(clientBuild, '.well-known', 'openapi.json');
    if (fs.existsSync(file)) return res.sendFile(file);
    const pubFile = path.join(__dirname, '..', 'client', 'public', '.well-known', 'openapi.json');
    if (fs.existsSync(pubFile)) return res.sendFile(pubFile);
    res.status(404).json({ error: 'Not Found' });
  });
  app.get(['/ard.json', '/.well-known/ard.json'], (req, res) => {
    res.type('application/json; charset=utf-8');
    const file = path.join(clientBuild, '.well-known', 'ard.json');
    if (fs.existsSync(file)) return res.sendFile(file);
    const pubFile = path.join(__dirname, '..', 'client', 'public', '.well-known', 'ard.json');
    if (fs.existsSync(pubFile)) return res.sendFile(pubFile);
    res.status(404).json({ error: 'Not Found' });
  });
  app.use(express.static(clientBuild, { index: false }));
  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    const publicClientRoutes = [
      '/',
      '/start',
      '/login',
      '/about',
      '/how-it-works',
      '/free-random-video-chat-no-signup',
      '/random-video-chat-mobile-browser',
      '/text-only-stranger-chat-no-camera',
      '/practice-english-speaking-no-signup',
      '/anonymous-vent-chat-online-free',
      '/privacy',
      '/legal',
      '/safety',
      '/community-guidelines',
      '/cookies',
      '/disclaimer',
      '/contact',
      '/articles',
      '/admin/articles',
    ];
    const isPublicRoute = publicClientRoutes.includes(req.path);
    const isArticleRoute = req.path.startsWith('/articles/') && !path.extname(req.path);
    const isPrivateRoute = [
      '/chat',
      '/users',
      '/match',
      '/profile',
      '/settings',
      '/groups',
      '/group/',
      '/user/',
    ].some((route) => req.path === route || req.path.startsWith(route));
    const isNonIndexableRoute =
      isPrivateRoute ||
      ['/login', '/admin/articles'].includes(req.path);

    if (isPublicRoute || isArticleRoute || isPrivateRoute) {
      if (isNonIndexableRoute) {
        res.set('X-Robots-Tag', 'noindex, nofollow');
      }
      const metadata = PUBLIC_PAGE_METADATA[req.path] ||
        (isArticleRoute
          ? await (async () => {
              try {
                const mongoose = require('mongoose');
                if (mongoose.connection.readyState === 1) {
                  const Article = require('./models/Article');
                  const slug = req.path.replace('/articles/', '');
                  const article = await Article.findOne({ slug, published: true }).select('title excerpt').lean();
                  if (article) {
                    return {
                      title: article.title + ' — Vibe Talk',
                      description: article.excerpt || ('Read ' + article.title + ' on Vibe Talk.'),
                    };
                  }
                }
              } catch (e) { /* fall through to default */ }
              return {
                title: 'Article — Vibe Talk',
                description: 'Read practical guides about online conversation, meeting people, and safer chat.',
              };
            })()
          : {
              title: 'Vibe Talk',
              description: 'Vibe Talk chat and community app.',
            });
      return renderClientPage(
        req,
        res,
        metadata,
        isNonIndexableRoute ? 'noindex, nofollow' : 'index, follow'
      );
    }

    if (path.extname(req.path)) {
      return res.status(404).type('text').send('Not found');
    }

    return res.status(404).send('Not found');
  });
  console.log(`Serving React app from ${clientBuild}`);
} else {
  console.warn(
    '[client/build] not found — only API routes are active. Run `npm run build` before deploy.'
  );
}

// Error handler (must be last)
app.use(errorHandler);

// Socket.io setup
setupSocket(io);

const PORT = process.env.PORT || 8081;
const HOST = process.env.HOST ?? '0.0.0.0';

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

const start = async () => {
  server
    .listen(PORT, HOST, () => {
      console.log(`Server running on http://${HOST}:${PORT}`);
    })
    .on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `Port ${PORT} is already in use. Close the other Node process or change PORT in server/.env.`
        );
      } else {
        console.error(err);
      }
      process.exit(1);
    });

  try {
    await connectDB();
  } catch (err) {
    console.error(err.message || err);
    console.error(
      '[MongoDB] Chat/login APIs tab tak kaam nahi karenge jab tak MongoDB chalu na ho (Windows: Services → MongoDB → Start, ya port 27017).'
    );
  }
};

start().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
