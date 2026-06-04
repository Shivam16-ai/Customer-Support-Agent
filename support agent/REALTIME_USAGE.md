# 🚀 Real-Time Features - Usage Guide

## Server Status
✅ **Running on http://127.0.0.1:5001**

## Access the Real-Time Features

### 1. CEO Dashboard
**URL**: http://127.0.0.1:5001/dashboard

**Features:**
- Live agent mail inbox (updates in real-time)
- High-priority alerts
- Command center to send commands
- Real-time metrics summary

### 2. Agent Mail System
**URL**: http://127.0.0.1:5001/agents-dashboard

**Features:**
- All 8 agents displayed as cards
- Click any agent to see their details
- View all emails sent to/received by agents
- Click "Send Email" to send emails to specific agents
- Real-time mail updates

### 3. Live Metrics
**URL**: http://127.0.0.1:5001/metrics-view

**Features:**
- Total tickets counter (live)
- Average latency with trends
- Classification accuracy
- Category distribution charts
- Auto-updates every 5 seconds

### 4. Real-Time Classifier
**URL**: http://127.0.0.1:5001/classify-realtime

**Features:**
- Real-time ticket classification
- Progress indicators (4 steps)
- Instant results with confidence scores
- Live latency indicator

## 📧 How to Send Emails to Agents

### Option 1: From Agent Dashboard
1. Go to http://127.0.0.1:5001/agents-dashboard
2. Click on any agent card
3. Click "📧 Send Email" button
4. Enter subject and message
5. Click "Send Email"

### Option 2: Send to All Agents
**URL**: http://127.0.0.1:5001/ceo_send_all.html

**Features:**
- Send one email to all 8 agents
- Select priority (High/Medium/Low)
- Quick templates available
- See delivery results for each agent

## 🎯 What You'll See

### Agent Dashboard Shows:
1. **9 Agent Cards** (CEO + 8 departments)
2. **Email Counts** (Total and Pending per agent)
3. **Recent Emails** (Last 10 emails per agent)
4. **Click to View** - Full email details
5. **Send Email** - CEO can send emails

### Clicking an Agent:
- Opens modal with agent details
- Shows department, role, description
- Lists all emails with full content
- Priority badges (color-coded)
- Work completion status
- Timestamps

## 🔴 Real-Time Indicators

When the server is running:
- Live dot pulses (🟢)
- Auto-refresh every 3-5 seconds
- Instant updates on new emails
- Real-time metrics updates

## 🧪 Test It Now

1. Open: http://127.0.0.1:5001/agents-dashboard
2. Click on "CEO Agent" card
3. Click "📧 Send Email" button
4. Enter:
   - Subject: "Test Email"
   - Message: "This is a test message to verify real-time email system"
5. Click "Send Email"
6. Watch as the email appears in the agent's mailbox in real-time!

## 📊 Dashboard Shows

**CEO Dashboard (http://127.0.0.1:5001/dashboard):**
```
👑 CEO Dashboard
├── Agent Mail Inbox (live)
│   ├── HR Agent - 5 mails (2 pending)
│   ├── Finance Agent - 3 mails
│   └── ... all agents listed
├── High Priority Alerts
└── Command Center
```

## ⚡ Quick Actions

### From CEO Dashboard:
1. Send commands to agents
2. Monitor inbox in real-time
3. View system metrics

### From Agent Dashboard:
1. Click agent → see details
2. Click "Send Email" → compose message
3. See emails appear instantly

## 🔄 Real-Time Updates

The system updates automatically:
- **Inbox**: Every 3 seconds
- **Metrics**: Every 5 seconds
- **Agent Status**: Continuous
- **Emails**: Instant on send/receive

---

**Next**: Open http://127.0.0.1:5001/agents-dashboard to see all agents and their emails!
