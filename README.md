# 🦅 TALONS AI v2.0

**9-engine AI chat with automatic fallback — never goes offline.**

One API fails → silently tries the next → you always get a response.  
All engines are **100% free**. No credit card needed for most.

---

## 🔋 The 9 Engines (Priority Order)

| # | Provider | Free Limit | Key Needed? | Speed |
|---|---|---|---|---|
| 1 | **Groq** | 14,400 req/day | ✅ Yes (free) | ⚡⚡⚡ Fastest |
| 2 | **Google Gemini** | 1,000 req/day | ✅ Yes (free) | ⚡⚡ Very fast |
| 3 | **Mistral AI** | 1B tokens/month | ✅ Yes (free) | ⚡⚡ Fast |
| 4 | **OpenRouter** | 30+ free models | ✅ Yes (free) | ⚡ Good |
| 5 | **Cohere** | 1,000 req/month | ✅ Yes (free) | ⚡ Good |
| 6 | **Together AI** | $25 free credit | ✅ Yes (free) | ⚡ Good |
| 7 | **Cloudflare AI** | Free tier | ✅ Yes (free) | ⚡ Good |
| 8 | **HuggingFace** | Free tier | ✅ Yes (free) | 🐢 Slower |
| 9 | **Pollinations** | Unlimited | ❌ No key ever | 🌸 Backup |

---

## 🚀 Deploy in 3 Steps

### Step 1 — Push to GitHub

```bash
git init && git add . && git commit -m "🦅 TALONS AI v2"
# Create repo at github.com then:
git remote add origin https://github.com/YOUR_USER/talons-ai.git
git push -u origin main
```

### Step 2 — Get Your Free API Keys

Open these tabs and register (all free, most need no credit card):

| Provider | Registration Link |
|---|---|
| Groq | https://console.groq.com |
| Gemini | https://aistudio.google.com |
| Mistral | https://console.mistral.ai |
| OpenRouter | https://openrouter.ai |
| Cohere | https://dashboard.cohere.com |
| Together AI | https://api.together.xyz |
| Cloudflare | https://dash.cloudflare.com |
| HuggingFace | https://huggingface.co/settings/tokens |

> **Tip:** Even adding just Groq + Gemini gives you rock-solid coverage.

### Step 3 — Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repo
3. In **Environment Variables**, add the keys from `.env.example`
4. Click **Deploy**

Vercel auto-detects Next.js — no config needed.  
Future pushes to `main` = automatic redeploy.

---

## 💻 Local Development

```bash
cp .env.example .env.local
# Fill in your keys in .env.local
npm install
npm run dev
# Open http://localhost:3000
```

---

## 🎮 Usage

| Command | Action |
|---|---|
| Type anything | AI chat (auto-picks best available engine) |
| `/image [description]` | Generate an image via Pollinations |
| `Enter` | Send message |
| `Shift+Enter` | New line |

---

## 📁 Structure

```
talons-ai/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main UI with sidebar + chat
│   ├── globals.css         # Void Cyber theme
│   └── api/chat/
│       └── route.ts        # 9-provider fallback engine
├── components/
│   ├── ChatInput.tsx       # Input bar
│   ├── MessageBubble.tsx   # Message renderer
│   └── ProviderBadge.tsx   # Shows which engine responded
├── .env.example            # All env vars documented
└── README.md
```

---

## ⚙️ How Fallback Works

```
Request → Groq? ✅ → Done
          Groq? ❌ → Gemini? ✅ → Done
                     Gemini? ❌ → Mistral? ✅ → Done
                                  ...
                                  Pollinations (always works) ✅ → Done
```

Each provider is tried in ~200ms. Total fallback chain completes in under 5 seconds.

---

MIT License · Built for zero-downtime AI
