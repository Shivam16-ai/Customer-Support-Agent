# 📬 CEO Agent Mail Inbox System - Setup & Usage Guide

## Overview

The **CEO Agent Mail Inbox System** is a complete web-based interface for viewing and managing all communications between the 8 agents and the CEO Agent. It displays:

- ✅ All incoming mails from the 8 agents
- ✅ CEO Agent's outgoing control commands
- ✅ Mail status tracking
- ✅ Real-time statistics
- ✅ Agent-to-CEO communication flow

## 🚀 Quick Start

### Using XAMPP (Your Current Setup)

1. **Ensure XAMPP is running**
   - Start MySQL/MariaDB
   - Start Apache (optional - not needed for FastAPI/Flask)

2. **Start the FastAPI Server**
   ```bash
   cd c:\xampp\htdocs\support agent
   uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```

   OR start the Flask Server:
   ```bash
   python app.py
   ```

3. **Access the Mail Inbox Dashboard**
   ```
   Browser: http://127.0.0.1:8000/mail-inbox
   (or http://127.0.0.1:5000/mail-inbox for Flask)
   ```

4. **Trigger Agent Cycle**
   - Click **"🚀 Run Agent Cycle"** button on the dashboard
   - All 8 agents will send mails to CEO Agent
   - CEO Agent will process mails and assign tasks
   - Results display in real-time

## 📊 Dashboard Features

### 1. Header Statistics
- **Total Mails**: Number of mails in CEO inbox
- **Unread**: Number of unread mails
- **High Priority**: Critical mails requiring immediate action

### 2. Tabs
- **📬 Agent Mails (Incoming)**: View mails sent FROM agents TO CEO Agent
- **👑 CEO Commands (Outgoing)**: View control commands sent FROM CEO Agent TO agents

### 3. Mail Cards
Each mail displays:
- Agent emoji and name
- Mail priority (High/Medium/Low)
- Subject line
- Preview of message body
- Status badge (Pending, Received, Approved)
- Timestamp

### 4. Interactive Features
- **Click any mail** → See full details in modal popup
- **View CEO Response** → See how CEO Agent responds to each mail
- **Approve Work** → Mark work as verified by CEO
- **Refresh** → Reload mails from database
- **Run Agent Cycle** → Trigger all agents to send new mails

## 🤖 The 8 Agents & Their Mail Flow

```
┌──────────────────────────────────────────────────┐
│          AGENT MAIL SENDING PROCESS              │
└──────────────────────────────────────────────────┘

    HR Agent (👨‍💼)              Finance Agent (💰)
         │                            │
         │  Send Mail                 │  Send Mail
         ├──────────────┬─────────────┤
         │              │              │
         ▼              ▼              ▼
    ┌─────────────────────────────────────┐
    │    CEO AGENT RECEIVES INBOX         │
    │    - 8 mails from agents            │
    │    - Total ~5-6 KB                  │
    │    - Mixed priorities               │
    └─────────────────────────────────────┘
         │              │              │
         │ Process      │ Search       │ Assign
         │ Mails        │ Keywords     │ Tasks
         │              │              │
         ▼              ▼              ▼
    ┌─────────────────────────────────────┐
    │  CEO AGENT SENDS CONTROL COMMANDS   │
    │  - Task assignments                 │
    │  - Work verification                │
    │  - Priorities & deadlines           │
    └─────────────────────────────────────┘
         │              │              │
    Send to HR      Send to Finance   Send to Dev
    Send to Ops     Send to Support   Send to AI
    Send to Security Send to Marketing
```

## 📋 Mail Display System

### Agent Mail Structure
```json
{
  "mail_id": "HR_Agent_1779247825.123456",
  "sender": "HR Agent",
  "recipient": "CEO Agent",
  "subject": "Work Report: Monitor employee workload...",
  "body": "ALERT: 12 tickets in manual review queue...",
  "mail_type": "work_report",
  "status": "pending",
  "priority": "Low",
  "work_completed": true,
  "timestamp": "2026-05-20T14:35:22.123456"
}
```

### CEO Command Structure
```json
{
  "mail_id": "CEO_CMD_1779247825.654321",
  "sender": "CEO Agent",
  "recipient": "Developer Agent",
  "subject": "Executive Control Command - Priority Medium",
  "body": "WEATHER FEATURE TASK ASSIGNED\nDevelop weather integration...",
  "mail_type": "ceo_command",
  "status": "pending",
  "priority": "Medium",
  "timestamp": "2026-05-20T14:35:25.654321"
}
```

## 🔄 Complete Mail Cycle

### Step 1: Run Agent Cycle
```
User clicks "🚀 Run Agent Cycle"
         │
         ▼
POST /api/agents/all-send-mails
```

### Step 2: All 8 Agents Run
```
HR Agent runs analysis → Generates AgentMessage → Sends mail
Finance Agent → Generates AgentMessage → Sends mail
Developer Agent → Generates AgentMessage → Sends mail
Marketing Agent → Generates AgentMessage → Sends mail
Operations Agent → Generates AgentMessage → Sends mail
Customer Support Agent → Generates AgentMessage → Sends mail
Security Agent → Generates AgentMessage → Sends mail
AI Learning Agent → Generates AgentMessage → Sends mail
```

### Step 3: Mails Stored in Database
```
SQLite Database (agent_mails.db) or MySQL
Each mail:
- Stored with unique mail_id
- Timestamped
- Status set to "pending"
- Priority assigned
```

### Step 4: CEO Agent Processes
```
CEO reads all 8 mails
  │
  ├─→ Analyze mail content
  ├─→ Search for keywords (weather, feature, etc.)
  ├─→ Determine if features implemented
  └─→ If not: Assign tasks to agents
```

### Step 5: CEO Sends Control Commands
```
CEO Agent sends commands to agents
- Task assignments
- Work verification
- Priorities
- Deadlines
```

### Step 6: Dashboard Updates
```
User clicks "Refresh" or runs new cycle
  │
  ▼
GET /api/mail/inbox
GET /api/mail/sent
  │
  ▼
Dashboard displays all mails and commands
in real-time with charts and statistics
```

## 💾 Using XAMPP's phpMyAdmin

If you want to use XAMPP's MySQL/MariaDB instead of SQLite:

1. **Open phpMyAdmin**
   ```
   http://localhost/phpmyadmin
   ```

2. **Create Database**
   ```sql
   CREATE DATABASE support_agent;
   CREATE TABLE mails (
       mail_id VARCHAR(255) PRIMARY KEY,
       sender VARCHAR(100),
       recipient VARCHAR(100),
       subject TEXT,
       body LONGTEXT,
       mail_type VARCHAR(50),
       status VARCHAR(50),
       priority VARCHAR(20),
       work_completed BOOLEAN,
       work_verified BOOLEAN,
       timestamp DATETIME,
       KEY recipient_idx (recipient),
       KEY sender_idx (sender)
   );
   ```

3. **Update mail_system.py** to use MySQL:
   ```python
   import mysql.connector
   
   conn = mysql.connector.connect(
       host="localhost",
       user="root",
       password="",
       database="support_agent"
   )
   ```

## 🔧 Troubleshooting

### Issue: "No mails displayed"
**Solution**: 
- Click **"🚀 Run Agent Cycle"** to trigger agents to send mails
- Check browser console (F12) for errors
- Verify API is running: `http://127.0.0.1:8000/api/mail/inbox`

### Issue: "API returns empty inbox"
**Solution**:
- Check if agent_mails.db exists
- Run: `python test_agents_mail_system.py` to populate DB
- Verify mail_system.py is importing correctly

### Issue: "CEO Agent not responding/assigning tasks"
**Solution**:
- Check CEO agent logic in agents.py
- Verify `send_control_command()` method is working
- Check `/api/mail/sent` endpoint for CEO commands

### Issue: "Refresh button shows loading forever"
**Solution**:
- Check if Flask/FastAPI server is running
- Look at terminal for error messages
- Check browser console (F12) for CORS errors
- Restart server: Stop and restart app.py or uvicorn

## 📌 API Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/mail/inbox` | GET | Fetch CEO Agent inbox (all incoming mails) |
| `/api/mail/sent` | GET | Fetch mails sent BY CEO Agent (commands) |
| `/api/agents/all-send-mails` | POST | Trigger all agents to run and send mails |
| `/api/agents/status` | GET | Get status of all 8 agents |
| `/api/mail/{id}/verify` | POST | CEO verifies and approves work |

## 🎯 Mail Priority System

```
┌─────────────────┬──────────────────────┐
│  Priority       │  Color & Meaning     │
├─────────────────┼──────────────────────┤
│  HIGH (🔴)      │ Urgent, immediate    │
│                 │ attention required   │
├─────────────────┼──────────────────────┤
│  MEDIUM (🟠)    │ Important, should    │
│                 │ monitor closely      │
├─────────────────┼──────────────────────┤
│  LOW (🟢)       │ Normal, operations   │
│                 │ running as expected  │
└─────────────────┴──────────────────────┘
```

## 📊 Mail Status Flow

```
PENDING → RECEIVED → REVIEWED → APPROVED
   ↓
ACTION_REQUIRED (if work incomplete)
```

- **PENDING**: Mail just sent, awaiting CEO review
- **RECEIVED**: CEO has read the mail
- **REVIEWED**: CEO has analyzed the mail
- **APPROVED**: CEO approved work completion
- **ACTION_REQUIRED**: Mail needs revision/additional work

## 🔍 Feature Implementation Check

The CEO Agent automatically checks for feature implementation:

### Current Check: Weather Feature
```python
weather_keywords = ['weather', 'temperature', 'climate', 'condition']

# If found in any agent mail: Feature IMPLEMENTED ✓
# If not found: Feature NOT IMPLEMENTED ✗
#   → CEO assigns task to Developer Agent
```

### How to Customize
Edit `/api/agents/all-send-mails` in main.py:
```python
# Change these keywords
feature_keywords = ['your', 'feature', 'keywords']

# Change which agent gets task
target_agent = "Developer Agent"  # or any agent

# Change task details
command = "YOUR CUSTOM TASK COMMAND HERE"
```

## 📈 Real-World Usage Example

### Scenario: Monitor Team Health
```
1. CEO clicks "🚀 Run Agent Cycle"
2. HR Agent analyzes workload → Sends mail
3. CEO reads mail → Sees workload is HIGH
4. CEO sends command: "Activate backup agent pool"
5. HR Agent receives command and executes
6. CEO verifies completion → Marks work APPROVED
```

### Scenario: Check Feature Implementation
```
1. CEO triggers cycle
2. All 8 agents send mails
3. CEO searches all mails for "weather" keyword
4. Finds 0 mentions → Feature NOT implemented
5. CEO sends task to Developer Agent:
   "Implement weather feature - Deadline: 7 days"
6. Developer Agent receives and starts work
7. Next cycle: Reports progress in mail
8. CEO verifies completion when done
```

## 🚀 Next Steps

1. **Start Server**: `python app.py` or `uvicorn main:app --reload`
2. **Open Dashboard**: `http://localhost:8000/mail-inbox`
3. **Run Cycle**: Click "🚀 Run Agent Cycle"
4. **View Mails**: Agent mails appear in real-time
5. **View Commands**: Switch to "👑 CEO Commands" tab
6. **Approve Work**: Click mail → Click "✓ Approve"

## 📞 Support

If mails still don't display:
1. Check terminal for error messages
2. Open browser F12 Developer Console
3. Check Network tab for failed API calls
4. Verify `agent_mails.db` exists in project directory
5. Run `python test_agents_mail_system.py` to verify agents work

---

**Status**: ✅ Mail display system is COMPLETE and READY

**Files Created**:
- `static/mail_inbox.html` - Mail inbox dashboard
- Updated `app.py` - Added `/mail-inbox` route
- Updated `main.py` - Added `/mail-inbox` route

**URL**: `http://127.0.0.1:8000/mail-inbox`
