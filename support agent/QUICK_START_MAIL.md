# 🚀 QUICK START - CEO AGENT MAIL SYSTEM

## 5-Minute Setup

### 1. Open Terminal
```powershell
cd c:\xampp\htdocs\support agent
```

### 2. Start Server
```powershell
# Easiest way (Windows):
start-mail-system.bat
# Select: 1 (FastAPI)

# OR manual:
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Open Dashboard
```
Browser: http://127.0.0.1:8000/mail-inbox
```

### 4. Run Agent Cycle
Click **🚀 Run Agent Cycle** button

### 5. Explore
- Click mails to see full details
- Switch to **👑 CEO Commands** tab
- Click **✓ Approve** to verify work

## 📊 What You'll See

```
Agent Mails Tab:
👨‍💼 HR Agent         → Send workload report
💰 Finance Agent      → Send fraud analysis
🛠️ Developer Agent    → Send performance report
📈 Marketing Agent     → Send sentiment analysis
⚙️ Operations Agent    → Send SLA report
🎧 Support Agent      → Send escalation report
🕵️ Security Agent     → Send threat report
🧠 AI Learning Agent  → Send accuracy report

CEO Commands Tab:
(Shows CEO's automatic responses and task assignments)
```

## ✅ Features

- ✅ Real-time mail display from all 8 agents
- ✅ CEO Agent automatic responses visible
- ✅ Click any mail for full details
- ✅ Approve work with 1 click
- ✅ Task assignment tracking
- ✅ Mobile responsive design
- ✅ Live statistics (total, unread, high priority)

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Cannot connect" | Make sure server is running (check terminal) |
| "No mails appear" | Click "🚀 Run Agent Cycle" to trigger agents |
| "API error" | Verify `agent_mails.db` exists in project folder |
| "Refresh not working" | Check browser console (F12) for errors |

## 📁 Key Files

- `static/mail_inbox.html` - The dashboard you'll see
- `main.py` - FastAPI server (port 8000)
- `app.py` - Flask server (port 5000)
- `agent_mails.db` - SQLite database (auto-created)
- `start-mail-system.bat` - Startup script

## 🎯 Test Flow

```
1. Start server ─→ 2. Open dashboard ─→ 3. Click "Run Agent Cycle"
        ↓                   ↓                      ↓
   "Running..."      "No mails yet"      "Loading agents..."
        ↓                   ↓                      ↓
   Server starts      Page loads          Agents run (0.5s)
        ↓                   ↓                      ↓
   Ready!            Waiting for data    Mails appear!
        ↓                   ↓                      ↓
   Port 8000        Listen for click    See all 8 mails
```

## 🌐 URLs

| URL | Purpose |
|-----|---------|
| `http://127.0.0.1:8000/mail-inbox` | **Main dashboard** |
| `http://127.0.0.1:8000/api/mail/inbox` | Incoming mails (JSON) |
| `http://127.0.0.1:8000/api/mail/sent` | CEO commands (JSON) |
| `http://127.0.0.1:8000/api/agents/status` | All agent status (JSON) |
| `http://127.0.0.1:8000/api/agents/all-send-mails` | Trigger cycle (POST) |

## 💡 Tips

- **First time**: Mails won't show until you click "🚀 Run Agent Cycle"
- **Refresh button**: Updates from database without new agent cycle
- **Click mail**: See full content + CEO response in popup
- **Second tab**: Switch to see CEO's outgoing commands
- **Approve button**: Marks work as verified by CEO

## 🆘 If Nothing Works

```powershell
# 1. Close everything (Ctrl+C)
# 2. Verify database exists
dir agent_mails.db

# 3. Run test to populate database
python test_agents_mail_system.py

# 4. Start server again
start-mail-system.bat

# 5. Open dashboard and click "Run Agent Cycle"
```

## 📞 Port Reference

- **FastAPI**: 8000 (RECOMMENDED)
- **Flask**: 5000

If port busy, change in:
- `main.py`: Line with `--port 8000`
- `app.py`: Line with `port=5000`

---

**🎉 Everything is ready! Just start the server and go!**
