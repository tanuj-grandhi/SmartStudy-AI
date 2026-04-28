/* ====================================================
   SmartStudy AI — Core App Utilities
   Auth, DB (Firebase + localStorage fallback),
   AI Scheduler, Streak, Score, Toast, Notifications
   ==================================================== */

// ── MOCK DATA ─────────────────────────────────────────
const MOCK_USER = {
  uid: "mock-uid-001",
  name: "Priya Sharma",
  email: "priya@example.com",
  studentType: "undergraduate",
  avatar: "PS"
};

const SUBJECT_COLORS = {
  "Mathematics":  "#5B7FFF",
  "Physics":      "#8B5CF6",
  "Chemistry":    "#22D3A5",
  "English":      "#F59E0B",
  "Biology":      "#EC4899",
  "History":      "#F97316",
  "Computer Science": "#06B6D4",
  "default":      "#64748B"
};

const AI_TIPS = [
  "Use the Pomodoro Technique: 25 min focus, 5 min break. Your brain retains more this way!",
  "Teach what you just learned to an imaginary student — it's the fastest way to find gaps.",
  "Physics problems get easier when you draw diagrams first. Visualize before you calculate.",
  "Review your notes within 24 hours to move information to long-term memory.",
  "For Chemistry, group similar reactions together. Patterns make memorization effortless.",
  "Morning study = better retention. Your prefrontal cortex is most active early in the day.",
  "Don't re-read — test yourself! Close the book and recall. This is 50% more effective.",
  "Hydrate while studying. Even mild dehydration reduces concentration by 15%.",
  "Break big topics into 3-question chunks: What is it? How does it work? Why does it matter?",
  "Use colorful mind maps for complex topics. Visual memory is powerful!",
  "If you're stuck, take a 10-min walk. Physical movement boosts creative problem-solving.",
  "Space your revision: review today, then in 3 days, then 7 days. This locks it in.",
  "Sleep is not optional — it's when your brain consolidates everything you studied.",
  "For exams: practice with old papers under timed conditions. Simulate the real thing.",
  "Make flashcards for formulas and key terms. Test yourself 5 minutes before sleeping.",
  "Break your study time into subjects — don't spend more than 90 min on one topic.",
  "Struggling with Physics? Try Khan Academy's short videos before diving into problems.",
  "For English essays: outline first (10 min), write fast (30 min), revise (20 min).",
  "Group study works for discussing concepts, not for first-time learning. Know the difference.",
  "Celebrate small wins! Checked off a session? That deserves a moment of pride. 🎉"
];

const BOT_RESPONSES = {
  "what should i study today": (ctx) =>
    `Based on your plan, today you should focus on **${ctx.todaySubjects.join(', ')}**. ${ctx.weakSubjects.length ? `Pay extra attention to **${ctx.weakSubjects[0]}** since it's one of your weaker areas.` : ''} You have ${ctx.dailyHours} hours allocated. Want me to break it down session by session?`,
  "i missed yesterday": (ctx) =>
    `No worries — everyone misses a day sometimes! I've rescheduled yesterday's sessions to the next available slots. Your streak has been noted, but let's bounce back today. Start with a **${ctx.weakSubjects[0] || 'short revision'}** session to ease back in. You've got this! 💪`,
  "tips for memorizing": () =>
    `Here are the top 3 memory techniques:\n\n1. **Active Recall** — close your book and recall everything from memory. Don't just re-read.\n2. **Spaced Repetition** — review material after 1 day, 3 days, 7 days, 14 days. This fights forgetting.\n3. **The Feynman Technique** — explain the concept out loud in simple words. If you stumble, that's what to study next!`,
  "motivate": () =>
    `You're doing amazing — seriously! Studying consistently is one of the hardest things to do. Remember: every session you complete is compounding your knowledge. Even 30 minutes today is 30 minutes more than yesterday. The exam is coming, but so is your success. Keep going! 🔥`,
  "how to study physics": () =>
    `Physics becomes manageable with this approach:\n\n1. **Concept first** — understand *why* before memorizing formulas\n2. **Draw it** — sketch diagrams for every problem\n3. **Derive formulas** — don't just memorize, understand where they come from\n4. **Practice daily** — solve at least 5 problems every day\n5. **Use dimensional analysis** to check your answers\n\nWant a specific topic explained?`,
  "exam strategy": (ctx) =>
    `With ${ctx.daysToExam} days to your exam, here's your strategy:\n\n**Week 1-2:** Complete all chapters, focus on understanding\n**Week 3:** Solve past papers, identify weak spots\n**Last week:** Only revision + mock tests\n\nYou're studying ${ctx.dailyHours} hrs/day — that's ${ctx.dailyHours * ctx.daysToExam} total hours. Make every one count!`,
  "default": () =>
    `Great question! As your AI study assistant, I'm here to help with:\n\n• **Study tips** and techniques\n• **Concept explanations** for your subjects\n• **Motivation** when you need a push\n• **Exam strategies** tailored to your timeline\n\nTry asking: "Explain Newton's laws" or "Tips for Chemistry organic reactions"`
};

// ── LOCAL STORAGE DB ──────────────────────────────────
const DB = {
  get: (key, def = null) => {
    try { const v = localStorage.getItem('ss_' + key); return v ? JSON.parse(v) : def; }
    catch { return def; }
  },
  set: (key, val) => {
    try { localStorage.setItem('ss_' + key, JSON.stringify(val)); } catch {}
  },
  remove: (key) => { try { localStorage.removeItem('ss_' + key); } catch {} }
};

// ── FIREBASE INTEGRATION ──────────────────────────────
let firebaseApp = null, firebaseAuth = null, firebaseDB = null;

async function initFirebase() {
  if (!CONFIG.hasFirebase) return false;
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js');
    const { getAuth }       = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
    const { getFirestore }  = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    firebaseApp  = initializeApp(CONFIG.firebase);
    firebaseAuth = getAuth(firebaseApp);
    firebaseDB   = getFirestore(firebaseApp);
    return true;
  } catch(e) { console.warn('Firebase init failed:', e); return false; }
}

// ── AUTH HELPERS ──────────────────────────────────────
const Auth = {
  async signup(name, email, password, studentType) {
    if (CONFIG.hasFirebase && firebaseAuth) {
      const { createUserWithEmailAndPassword, updateProfile } =
        await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      await updateProfile(cred.user, { displayName: name });
      const user = { uid: cred.user.uid, name, email, studentType, avatar: name.split(' ').map(w=>w[0]).join('').toUpperCase() };
      DB.set('user', user);
      return user;
    }
    // Fallback: localStorage auth
    const user = { uid: 'local-' + Date.now(), name, email, studentType, avatar: name.split(' ').map(w=>w[0]).join('').toUpperCase() };
    DB.set('user', user);
    DB.set('auth', { email, password });
    return user;
  },

  async login(email, password) {
    if (CONFIG.hasFirebase && firebaseAuth) {
      const { signInWithEmailAndPassword } =
        await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
      const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
      return DB.get('user') || { uid: cred.user.uid, name: cred.user.displayName, email, avatar: 'U' };
    }
    const stored = DB.get('auth');
    if (!stored || stored.email !== email || stored.password !== password) throw new Error('Invalid credentials');
    return DB.get('user');
  },

  logout() {
    if (CONFIG.hasFirebase && firebaseAuth) firebaseAuth.signOut().catch(()=>{});
    DB.remove('sessionToken');
    window.location.href = '../index.html';
  },

  current() { return DB.get('user'); },
  isLoggedIn() { return !!DB.get('user') && !!DB.get('sessionToken'); }
};

// ── AI SCHEDULER ──────────────────────────────────────
const Scheduler = {
  DIFFICULTY_MINS: { easy: 45, medium: 60, hard: 90 },
  DAYS: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],

  async generatePlan(subjects, prefs) {
    if (CONFIG.hasOpenAI && CONFIG.openai.apiKey) {
      try { return await this._openAIPlan(subjects, prefs); }
      catch(e) { console.warn('OpenAI plan failed, using local:', e); }
    }
    return this._localPlan(subjects, prefs);
  },

  async _openAIPlan(subjects, prefs) {
    const prompt = `Generate a 7-day study plan as JSON for a student.
Subjects: ${subjects.map(s=>`${s.name} (${s.difficulty}, exam in ${s.daysLeft} days)`).join(', ')}
Weak subjects: ${prefs.weakSubjects.join(', ')}
Daily hours: ${prefs.dailyHours}
Study time: ${prefs.preferredTime}

Return JSON: { plan: [ { day: "Monday", sessions: [ { subject, topic, duration, difficulty } ] } ] }`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${CONFIG.openai.apiKey}` },
      body: JSON.stringify({ model: CONFIG.openai.model, messages: [{ role: 'user', content: prompt }], temperature: 0.7 })
    });
    const data = await res.json();
    const text = data.choices[0].message.content;
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]).plan;
    throw new Error('Bad OpenAI response');
  },

  _localPlan(subjects, prefs) {
    const maxMinsPerDay = prefs.dailyHours * 60;
    const plan = [];
    const topics = { 
      Mathematics: ['Algebra','Calculus','Trigonometry','Statistics','Geometry'],
      Physics: ['Mechanics','Thermodynamics','Optics','Electrostatics','Waves'],
      Chemistry: ['Organic','Inorganic','Physical','Electrochemistry','Polymers'],
      English: ['Grammar','Essay Writing','Reading Comprehension','Literature','Vocabulary'],
      default: ['Chapter 1','Chapter 2','Chapter 3','Chapter 4','Review']
    };

    // Sort: weak + hard + near-exam get priority
    const sorted = [...subjects].sort((a, b) => {
      let scoreA = 0, scoreB = 0;
      if (prefs.weakSubjects.includes(a.name)) scoreA += 3;
      if (prefs.weakSubjects.includes(b.name)) scoreB += 3;
      if (a.difficulty === 'hard') scoreA += 2;
      if (b.difficulty === 'hard') scoreB += 2;
      scoreA += Math.max(0, 60 - (a.daysLeft || 45)) / 10;
      scoreB += Math.max(0, 60 - (b.daysLeft || 45)) / 10;
      return scoreB - scoreA;
    });

    for (let d = 0; d < 7; d++) {
      const sessions = [];
      let minsUsed = 0;
      const topicIdx = {};

      for (const subj of sorted) {
        if (minsUsed >= maxMinsPerDay) break;
        const isWeak = prefs.weakSubjects.includes(subj.name);
        const dur = isWeak ? 60 : this.DIFFICULTY_MINS[subj.difficulty] || 60;
        if (minsUsed + dur > maxMinsPerDay) continue;

        const tList = topics[subj.name] || topics.default;
        topicIdx[subj.name] = ((topicIdx[subj.name] || 0) + d) % tList.length;
        const topic = isWeak ? `Revision: ${tList[topicIdx[subj.name]]}` : tList[(d + sorted.indexOf(subj)) % tList.length];

        sessions.push({ subject: subj.name, topic, duration: dur, difficulty: subj.difficulty, status: 'pending', id: `${d}-${subj.name}` });
        minsUsed += dur + 15; // 15 min break
      }
      plan.push({ day: this.DAYS[d], sessions });
    }
    return plan;
  },

  reschedule(plan, missedSession) {
    // Find next available day with room
    const today = new Date().getDay();
    for (let i = 1; i < 7; i++) {
      const dayIdx = (today + i) % 7;
      if (plan[dayIdx]) {
        plan[dayIdx].sessions.push({ ...missedSession, status: 'pending', rescheduled: true });
        break;
      }
    }
    return plan;
  },

  spacedRepetition(topic, studiedDate = new Date()) {
    return [3, 7, 14].map(days => {
      const d = new Date(studiedDate);
      d.setDate(d.getDate() + days);
      return { topic: `Review: ${topic}`, date: d.toISOString().split('T')[0], duration: 30, difficulty: 'easy' };
    });
  }
};

// ── SCORE & STREAK ────────────────────────────────────
const StudyScore = {
  calculate(plan) {
    const todayIdx = (new Date().getDay() + 6) % 7;
    const today = plan[todayIdx];
    if (!today) return 0;
    const total = today.sessions.length;
    const done  = today.sessions.filter(s => s.status === 'done').length;
    return total ? Math.round((done / total) * 100) : 0;
  },

  updateStreak() {
    const today = new Date().toDateString();
    const data  = DB.get('streak', { count: 0, lastDate: null });
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    if (data.lastDate === today) return data.count;
    if (data.lastDate === yesterday.toDateString()) {
      const newCount = data.count + 1;
      DB.set('streak', { count: newCount, lastDate: today });
      return newCount;
    }
    DB.set('streak', { count: 1, lastDate: today });
    return 1;
  },

  getStreak() { return DB.get('streak', { count: 0 }).count; }
};

// ── GEMINI CHATBOT (Primary AI — Free) ───────────────
const GeminiBot = {
  MODELS: [
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
    'gemini-1.5-flash-8b',
    'gemini-1.5-pro',
    'gemini-pro'
  ],

  async chat(messages, ctx) {
    const systemPrompt = `You are SmartStudy AI — a smart, friendly, and knowledgeable AI assistant built into a study planner app.
Student name: ${ctx.name}.
Subjects they study: ${ctx.subjects.length ? ctx.subjects.join(', ') : 'general topics'}.
Weak subjects: ${ctx.weakSubjects.length ? ctx.weakSubjects.join(', ') : 'none specified'}.
Daily study hours: ${ctx.dailyHours}. Days to next exam: ${ctx.daysToExam}.

Your behavior rules:
- Answer ANY question asked — academic, general knowledge, science, math, history, coding, etc.
- For subject questions: give clear, structured explanations with examples.
- For study/motivation questions: be warm and encouraging.
- Always use markdown: **bold** for key terms, bullet points for lists, numbered steps for processes.
- Keep responses helpful and concise (not too long, not too short).
- Never say "I can only answer study questions" — you can answer everything.`;

    // Build Gemini conversation format
    const geminiMessages = [
      {
        role: 'user',
        parts: [{ text: systemPrompt + '\n\nConfirm you understand your role in one sentence.' }]
      },
      {
        role: 'model',
        parts: [{ text: `Understood! I'm SmartStudy AI for ${ctx.name}, ready to answer any question — academic subjects, general knowledge, study tips, and more. 🎓` }]
      }
    ];

    // Add conversation history (skip welcome message from bot)
    for (const m of messages) {
      if (m.role === 'assistant' && m.content.includes("I'm your **SmartStudy AI** assistant")) continue;
      geminiMessages.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      });
    }

    // Try each model in order until one works
    for (const model of this.MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${CONFIG.gemini.apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: geminiMessages,
            generationConfig: {
              temperature: 0.75,
              maxOutputTokens: 1500,
              topP: 0.95
            },
            safetySettings: [
              { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_ONLY_HIGH' },
              { category: 'HARM_CATEGORY_HATE_SPEECH',       threshold: 'BLOCK_ONLY_HIGH' },
              { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
              { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
            ]
          })
        });

        const data = await res.json();

        // Handle quota/model errors — try next model
        if (data.error) {
          const code = data.error.status || '';
          const tryNext = ['RESOURCE_EXHAUSTED','NOT_FOUND','PERMISSION_DENIED','INVALID_ARGUMENT'];
          if (tryNext.includes(code) || res.status === 429 || res.status === 404 || res.status === 403) {
            console.warn(`Model ${model} unavailable (${res.status} ${code}), trying next...`);
            continue;
          }
          throw new Error(data.error.message);
        }

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          const reason = data.candidates?.[0]?.finishReason;
          if (reason === 'SAFETY') throw new Error('Response blocked by safety filter. Please rephrase your question.');
          continue;
        }

        return text;
      } catch (e) {
        if (e.message.includes('safety') || e.message.includes('rephrase')) throw e;
        console.warn(`Gemini model ${model} error:`, e.message);
      }
    }

    throw new Error('Gemini API key is not authorized for any model. Please visit https://aistudio.google.com/app/apikey to create or fix your API key.');
  }
};

// ── CLAUDE CHATBOT (Fallback) ─────────────────────────
const ClaudeBot = {
  async chat(messages, userCtx) {
    // Priority: Gemini (free) → Claude → Local offline bot
    if (CONFIG.hasGemini) {
      try { return await GeminiBot.chat(messages, userCtx); }
      catch(e) {
        console.warn('Gemini API failed:', e.message);
        // Show helpful error message to user
        if (e.message.includes('not authorized') || e.message.includes('exhausted') || e.message.includes('API key')) {
          return `⚠️ **Gemini API Key Issue**\n\nYour API key doesn't have access to any Gemini model. Here's how to fix it:\n\n1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)\n2. Create a **new API key**\n3. Paste it in \`js/config.js\` → \`gemini.apiKey\`\n\nIn the meantime, I can still answer basic study questions using my offline mode!`;
        }
      }
    }
    if (CONFIG.hasClaude && CONFIG.anthropic.apiKey) {
      try { return await this._claudeAPI(messages, userCtx); }
      catch(e) { console.warn('Claude API failed:', e.message); }
    }
    return this._localBot(messages[messages.length - 1].content, userCtx);
  },

  async _claudeAPI(messages, ctx) {
    const systemPrompt = `You are SmartStudy AI, a friendly and motivating study assistant for ${ctx.name}.
They study: ${ctx.subjects.join(', ')}. Weak in: ${ctx.weakSubjects.join(', ')}.
Exam in ${ctx.daysToExam} days. Daily study hours: ${ctx.dailyHours}.
Answer ANY question. Be concise, encouraging, and practical. Use markdown for formatting.`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CONFIG.anthropic.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: CONFIG.anthropic.model,
        max_tokens: 1024,
        system: systemPrompt,
        messages: messages.map(m => ({ role: m.role, content: m.content }))
      })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.content[0].text;
  },

  _localBot(input, ctx) {
    const lower = input.toLowerCase();
    for (const [key, fn] of Object.entries(BOT_RESPONSES)) {
      if (key !== 'default' && lower.includes(key)) return fn(ctx);
    }
    if (lower.includes('motivat') || lower.includes('tired') || lower.includes('give up')) return BOT_RESPONSES.motivate(ctx);
    if (lower.includes('physics')) return BOT_RESPONSES['how to study physics'](ctx);
    if (lower.includes('exam') || lower.includes('strategy')) return BOT_RESPONSES['exam strategy'](ctx);
    return BOT_RESPONSES.default(ctx);
  }
};


// ── EMAILJS ───────────────────────────────────────────
const EmailService = {
  async sendReminder(toEmail, toName, sessions, examName, daysLeft) {
    if (!CONFIG.hasEmailJS) { console.log('EmailJS not configured'); return; }
    try {
      emailjs.init(CONFIG.emailjs.publicKey);
      await emailjs.send(CONFIG.emailjs.serviceId, CONFIG.emailjs.templateId, {
        student_name: toName,
        to_email: toEmail,
        today_sessions: sessions.map(s => `${s.subject} — ${s.topic} (${s.duration} min)`).join('\n'),
        exam_name: examName,
        days_left: daysLeft
      });
      showToast('Reminder email sent! 📧', 'success');
    } catch(e) { console.warn('EmailJS error:', e); }
  }
};

// ── ONESIGNAL ─────────────────────────────────────────
const PushService = {
  init() {
    if (!CONFIG.hasOneSignal) return;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    OneSignalDeferred.push(async (OneSignal) => {
      await OneSignal.init({ appId: CONFIG.onesignal.appId, allowLocalhostAsSecureOrigin: true });
    });
  },
  async requestPermission() {
    if (!CONFIG.hasOneSignal || !window.OneSignal) return;
    try { await OneSignal.Notifications.requestPermission(); } catch(e) {}
  },
  async sendNotification(title, message) {
    if (!CONFIG.hasOneSignal) return;
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body: message, icon: '../assets/icon.png' });
    }
  }
};

// ── TOAST ─────────────────────────────────────────────
function showToast(msg, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]||'ℹ️'}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'fadeOut .3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── SIDEBAR / TOPBAR RENDERER ─────────────────────────
function renderLayout(pageId, title) {
  const user = Auth.current() || MOCK_USER;
  const streak = StudyScore.getStreak();

  const navItems = [
    { id: 'dashboard',   icon: '⊞',  label: 'Dashboard',    href: 'dashboard.html' },
    { id: 'study-plan',  icon: '📅', label: 'Study Plan',   href: 'study-plan.html' },
    { id: 'subjects',    icon: '📚', label: 'Subjects',      href: 'subjects.html' },
    { id: 'analytics',   icon: '📊', label: 'Analytics',     href: 'analytics.html' },
    { id: 'ai-chat',     icon: '🤖', label: 'AI Chat',       href: 'ai-chat.html' },
    { id: 'settings',    icon: '⚙️', label: 'Settings',      href: 'settings.html' }
  ];

  const sidebarHTML = `
<aside class="sidebar" id="sidebar">
  <div class="sidebar-logo">
    <div class="logo-icon">🎓</div>
    <div>
      <div class="logo-text">Smart<span>Study</span> AI</div>
      <div class="text-xs text-muted">Study Smarter</div>
    </div>
  </div>
  <nav class="sidebar-nav">
    ${navItems.map(n => `
      <a href="${n.href}" class="nav-link ${pageId === n.id ? 'active' : ''}" id="nav-${n.id}">
        <span style="font-size:18px">${n.icon}</span>
        <span>${n.label}</span>
      </a>`).join('')}
  </nav>
  <div class="sidebar-footer">
    <div class="nav-link" onclick="Auth.logout()" style="cursor:pointer;color:var(--danger)">
      <span>🚪</span><span>Logout</span>
    </div>
  </div>
</aside>`;

  const topbarHTML = `
<header class="topbar">
  <button class="hamburger icon-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰</button>
  <div class="topbar-title">${title}</div>
  <div class="streak-badge">🔥 ${streak} day streak</div>
  <div class="icon-btn" onclick="toggleNotifPanel()" title="Notifications">
    🔔 <span class="notif-dot"></span>
  </div>
  <div class="avatar" onclick="window.location.href='settings.html'" title="${user.name}">${user.avatar || 'U'}</div>
</header>`;

  // Inject into #sidebar-mount and #topbar-mount
  const sm = document.getElementById('sidebar-mount');
  const tm = document.getElementById('topbar-mount');
  if (sm) sm.innerHTML = sidebarHTML;
  if (tm) tm.innerHTML = topbarHTML;
}

function toggleNotifPanel() {
  showToast('No new notifications', 'info');
}

// ── MARKDOWN-LITE RENDERER ────────────────────────────
function renderMarkdown(text) {
  if (!text) return '';
  let html = text
    // Escape HTML to prevent XSS
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    // Code blocks (``` ... ```)
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre style="background:var(--navy);border:1px solid var(--border);border-radius:8px;padding:12px;overflow-x:auto;font-size:13px;margin:8px 0"><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code style="background:var(--navy);padding:2px 6px;border-radius:4px;font-size:13px;color:var(--accent)">$1</code>')
    // Headings ### ## #
    .replace(/^### (.+)$/gm, '<h4 style="margin:12px 0 6px;font-size:14px;color:var(--accent)">$1</h4>')
    .replace(/^## (.+)$/gm,  '<h3 style="margin:14px 0 6px;font-size:15px;color:var(--accent)">$1</h3>')
    .replace(/^# (.+)$/gm,   '<h2 style="margin:14px 0 8px;font-size:16px;color:var(--accent)">$1</h2>')
    // Bold and italic
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g,     '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,         '<em>$1</em>')
    // Blockquotes
    .replace(/^&gt; (.+)$/gm, '<blockquote style="border-left:3px solid var(--accent);padding-left:12px;color:var(--muted);margin:6px 0">$1</blockquote>')
    // Numbered lists
    .replace(/^\d+\. (.+)$/gm, '<li style="margin:3px 0 3px 18px;list-style:decimal">$1</li>')
    // Bullet lists (- or *)
    .replace(/^[-*] (.+)$/gm,  '<li style="margin:3px 0 3px 18px;list-style:disc">$1</li>')
    // Wrap consecutive <li> in <ul>
    .replace(/(<li[\s\S]*?<\/li>(\s*<li[\s\S]*?<\/li>)*)/g, '<ul style="padding:4px 0;margin:4px 0">$1</ul>')
    // Horizontal rule
    .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid var(--border);margin:12px 0">')
    // Paragraphs — double newlines
    .replace(/\n\n/g, '</p><p style="margin:6px 0">')
    // Single line breaks
    .replace(/\n/g, '<br>')
    // Wrap in paragraph
    .replace(/^/, '<p style="margin:0">').replace(/$/, '</p>');
  return html;
}

// ── DATE HELPERS ──────────────────────────────────────
function daysFromNow(n) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}
function daysBetween(dateStr) {
  const now = new Date(); now.setHours(0,0,0,0);
  const target = new Date(dateStr);
  return Math.max(0, Math.round((target - now) / 86400000));
}
function todayStr() { return new Date().toISOString().split('T')[0]; }
function getDayName() { return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()]; }

// ── INIT ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await initFirebase();
  PushService.init();
});
