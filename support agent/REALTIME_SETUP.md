# Real-Time SupportAI Setup Guide

## Overview
This document explains how to set up and run the real-time features of the SupportAI platform.

## What's Real-Time?

The real-time features include:
- **Live ticket classification** with WebSocket updates
- **Real-time CEO dashboard** showing all agent activities
- **Live metrics dashboard** with auto-updating charts
- **Agent mail system** with real-time updates
- **Fraud alert streaming**

## Installation

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the Real-Time Server

```bash
python realtime_server.py
```

The real-time server runs on port **5001** by default.

### 3. Access Real-Time Features

Open your browser and navigate to:

- **CEO Dashboard**: http://127.0.0.1:5001/dashboard
- **Agents Dashboard**: http://127.0.0.1:5001/agents-dashboard  
- **Live Metrics**: http://127.0.0.1:5001/metrics-view
- **Real-Time Classifier**: http://127.0.0.1:5001/classify-realtime

## Real-Time Features Explained

### 1. CEO Dashboard

The CEO dashboard shows:
- Real-time agent mail inbox
- High-priority alerts
- Command center to send commands to agents
- Live metrics summary
- System health indicators

### 2. Agent Mail System

The agent dashboard displays:
- All 8 agents (HR, Finance, Developer, Marketing, Operations, Support, Security/Fraud, AI Learning)
- Mail counts per agent
- Recent mail history
- Status indicators

### 3. Live Metrics

The metrics dashboard shows:
- Total tickets processed (live counter)
- Average latency (ms)
- Classification accuracy
- Category distribution (bar charts)
- Real-time updates every 5 seconds

### 4. Fraud Alert Streaming

Real-time fraud detection with alerts for:
- High-priority tickets
- Spam classification
- Billing issues
- Suspicious patterns

## WebSocket API

### Client-Side Events

```javascript
// Connect to WebSocket
const socket = io('http://127.0.0.1:5001');

// Subscribe to dashboard
socket.emit('join_dashboard');

// Subscribe to metrics
socket.emit('subscribe_metrics');

// Subscribe to fraud alerts
socket.emit('subscribe_fraud_alerts');

// Subscribe to agent mail updates
socket.emit('subscribe_agent_mail', { agent_name: 'CEO Agent' });

// Send CEO command
socket.emit('send_agent_command', {
  target_agent: 'Developer Agent',
  command: 'CHECK SYSTEM HEALTH',
  priority: 'High'
});
```

### Server-Side Events

```javascript
// Classification complete
socket.on('classification_complete', (data) => {
  console.log('Classification result:', data);
});

// Live alerts
socket.on('live_alert', (data) => {
  console.log('New alert:', data);
});

// Dashboard updates
socket.on('dashboard_update', (data) => {
  console.log('Dashboard update:', data);
});

// Metrics updates
socket.on('live_metrics_update', (data) => {
  console.log('Metrics:', data.data);
});
```

## Architecture

### Real-Time Server (`realtime_server.py`)

- **Flask-SocketIO** for WebSocket communication
- Background threads for:
  - Metrics updates (every 5 seconds)
  - Agent mail monitoring (every 3 seconds)
- Rooms for real-time grouping:
  - `dashboard` - CEO dashboard updates
  - `metrics` - Live metrics updates
  - `fraud_alerts` - Fraud alert streaming
  - `agent_<name>` - Individual agent mail updates

### Frontend Components

- **dashboard.html** - CEO dashboard with live agent mail inbox
- **agents_dashboard.html** - Agent mail system viewer
- **metrics_view.html** - Live metrics with charts
- **classify_realtime.html** - Real-time classifier with WebSocket updates

## Deployment

### Development

```bash
python realtime_server.py
```

### Production (with eventlet)

```bash
pip install eventlet
python realtime_server.py
```

### Docker

```bash
docker-compose up --build
```

## Troubleshooting

### Connection Issues

If WebSocket connections fail:

1. Check if port 5001 is open
2. Verify Flask-SocketIO is installed: `pip install Flask-SocketIO`
3. Check browser console for errors
4. Ensure no firewall is blocking the connection

### Real-Time Updates Not Working

1. Verify the server is running on port 5001
2. Check browser console for WebSocket connection status
3. Ensure background threads are running

## Performance Considerations

- WebSocket connections are lightweight
- Background threads run every 3-5 seconds
- Browser-side caching reduces redundant updates
- Use production-ready WSGI server (eventlet) for high concurrency

## Security

- WebSocket connections use CORS for security
- Production should use HTTPS
- Consider adding authentication for sensitive operations

## Next Steps

- Integrate with your existing Flask app
- Add user authentication
- Implement data persistence for WebSocket messages
- Add alert thresholds and notifications
- Consider Redis for scaling to multiple server instances
