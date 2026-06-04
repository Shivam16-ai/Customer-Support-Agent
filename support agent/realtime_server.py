"""
Real-Time SupportAI Server with WebSocket Support
Adds live updates for ticket classification, fraud alerts, and agent reports.
"""
from flask import Flask, request, jsonify, render_template
from flask_socketio import SocketIO, emit, join_room, leave_room
import joblib
import pandas as pd
import threading
import time
from datetime import datetime
from agents import ceo_agent
from mail_system import mail_db, MailStatus, MailType
import logging

logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config['SECRET_KEY'] = 'supportai-realtime-secret-key-2026'
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Load models
category_model = joblib.load("category_model.pkl")
priority_model = joblib.load("priority_model.pkl")


# ── REAL-TIME TICKET CLASSIFICATION ─────────────────────────────────────

@socketio.on('classify_ticket')
def handle_ticket_classification(data):
    """Real-time ticket classification with WebSocket"""
    try:
        text = data.get('text', '').strip()
        session_id = data.get('session_id', 'anon')
        
        if not text or len(text) < 5:
            emit('classification_error', {
                'message': 'Please enter at least 5 characters',
                'timestamp': datetime.utcnow().isoformat()
            })
            return
        
        # Simulate real-time processing stages
        emit('processing_stage', {
            'stage': 'analyzing',
            'message': 'Analyzing ticket text...',
            'progress': 25,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        time.sleep(0.1)  # Simulate processing
        
        emit('processing_stage', {
            'stage': 'predicting',
            'message': 'Running ML models...',
            'progress': 60,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        # Make predictions
        category = category_model.predict([text])[0]
        priority = priority_model.predict([text])[0]
        
        category_proba = category_model.predict_proba([text])[0]
        priority_proba = priority_model.predict_proba([text])[0]
        
        category_classes = category_model.classes_
        priority_classes = priority_model.classes_
        
        emit('processing_stage', {
            'stage': 'routing',
            'message': 'Routing to appropriate team...',
            'progress': 90,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        time.sleep(0.05)
        
        result = {
            'ticket_text': text,
            'predictions': {
                'category': category,
                'priority': priority
            },
            'confidence': {
                'category': {
                    class_name: float(prob) 
                    for class_name, prob in zip(category_classes, category_proba)
                },
                'priority': {
                    class_name: float(prob) 
                    for class_name, prob in zip(priority_classes, priority_proba)
                }
            },
            'session_id': session_id,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        emit('classification_complete', result)
        
        # Broadcast to dashboard if category is High priority or Fraud
        if priority == 'High' or category in ['Spam', 'Billing']:
            socketio.emit('live_alert', {
                'type': 'high_priority',
                'category': category,
                'priority': priority,
                'text_preview': text[:100],
                'timestamp': datetime.utcnow().isoformat()
            }, room='dashboard')
            
    except Exception as e:
        emit('classification_error', {
            'message': str(e),
            'timestamp': datetime.utcnow().isoformat()
        })


# ── REAL-TIME DASHBOARD UPDATES ───────────────────────────────────────

@socketio.on('join_dashboard')
def join_dashboard():
    """Join dashboard room for real-time updates"""
    join_room('dashboard')
    emit('dashboard_joined', {
        'message': 'Joined real-time dashboard',
        'timestamp': datetime.utcnow().isoformat()
    })
    
    # Send current CEO inbox status
    try:
        inbox = ceo_agent.receive_agent_mails()
        emit('dashboard_update', {
            'type': 'inbox_status',
            'data': inbox,
            'timestamp': datetime.utcnow().isoformat()
        })
    except Exception as e:
        logger.error(f"Error sending inbox status: {e}")


@socketio.on('leave_dashboard')
def leave_dashboard():
    """Leave dashboard room"""
    leave_room('dashboard')
    emit('dashboard_left', {
        'message': 'Left real-time dashboard',
        'timestamp': datetime.utcnow().isoformat()
    })


# ── AGENT MAIL SYSTEM UPDATES ─────────────────────────────────────────

@socketio.on('subscribe_agent_mail')
def subscribe_agent_mail(data):
    """Subscribe to real-time agent mail updates"""
    agent_name = data.get('agent_name', 'CEO Agent')
    room_name = f'agent_{agent_name.replace(" ", "_")}'
    join_room(room_name)
    
    emit('subscription_confirmed', {
        'agent': agent_name,
        'room': room_name,
        'message': f'Subscribed to {agent_name} mail updates',
        'timestamp': datetime.utcnow().isoformat()
    })
    
    # Send recent mails
    sent_mails = mail_db.get_sent_mails(agent_name, limit=10)
    emit('agent_mail_update', {
        'type': 'recent_mails',
        'agent': agent_name,
        'mails': sent_mails,
        'timestamp': datetime.utcnow().isoformat()
    })


@socketio.on('send_agent_command')
def send_agent_command(data):
    """Send CEO command to specific agent"""
    try:
        target_agent = data.get('target_agent')
        command = data.get('command')
        priority = data.get('priority', 'High')
        
        result = ceo_agent.send_control_command(
            target_agent=target_agent,
            command=command,
            priority=priority
        )
        
        if result:
            # Broadcast to dashboard
            socketio.emit('dashboard_update', {
                'type': 'new_command',
                'target_agent': target_agent,
                'command': command,
                'priority': priority,
                'timestamp': datetime.utcnow().isoformat()
            }, room='dashboard')
            
            # Send to agent room
            room_name = f'agent_{target_agent.replace(" ", "_")}'
            emit('command_received', {
                'command': command,
                'priority': priority,
                'timestamp': datetime.utcnow().isoformat()
            }, room=room_name)
            
            emit('command_sent', {
                'success': True,
                'message': f'Command sent to {target_agent}',
                'timestamp': datetime.utcnow().isoformat()
            })
        else:
            emit('command_sent', {
                'success': False,
                'message': 'Failed to send command',
                'timestamp': datetime.utcnow().isoformat()
            })
            
    except Exception as e:
        emit('command_sent', {
            'success': False,
            'message': str(e),
            'timestamp': datetime.utcnow().isoformat()
        })


# ── FRAUD ALERT STREAM ────────────────────────────────────────────────

@socketio.on('subscribe_fraud_alerts')
def subscribe_fraud_alerts(data):
    """Subscribe to real-time fraud alerts"""
    join_room('fraud_alerts')
    
    emit('fraud_subscription_confirmed', {
        'message': 'Subscribed to fraud alerts',
        'timestamp': datetime.utcnow().isoformat()
    })
    
    # Send last 10 fraud alerts from database
    from mysql_config import get_mysql_connection
    try:
        conn = get_mysql_connection()
        cur = conn.cursor()
        cur.execute("""
            SELECT text, category, priority, feedback_status, created_at
            FROM tickets 
            WHERE category IN ('Spam', 'Billing') 
               OR feedback_status = 'rejected'
            ORDER BY created_at DESC LIMIT 10
        """)
        recent_frauds = []
        for row in cur.fetchall():
            recent_frauds.append({
                'text': row[0],
                'category': row[1],
                'priority': row[2],
                'status': row[3],
                'timestamp': str(row[4])
            })
        cur.close()
        conn.close()
        
        emit('recent_fraud_alerts', {
            'alerts': recent_frauds,
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error fetching fraud history: {e}")


# ── LIVE METRICS STREAM ───────────────────────────────────────────────

@socketio.on('subscribe_metrics')
def subscribe_metrics(data):
    """Subscribe to real-time metrics updates"""
    join_room('metrics')
    
    emit('metrics_subscription_confirmed', {
        'message': 'Subscribed to live metrics',
        'timestamp': datetime.utcnow().isoformat()
    })
    
    # Send current metrics
    from database import TicketDatabase
    db = TicketDatabase()
    stats = db.get_statistics()
    
    emit('live_metrics_update', {
        'type': 'initial',
        'data': stats,
        'timestamp': datetime.utcnow().isoformat()
    })


def metrics_update_loop():
    """Background thread to send metrics updates"""
    from database import TicketDatabase
    db = TicketDatabase()
    
    while True:
        try:
            time.sleep(5)  # Update every 5 seconds
            stats = db.get_statistics()
            
            socketio.emit('live_metrics_update', {
                'type': 'update',
                'data': stats,
                'timestamp': datetime.utcnow().isoformat()
            }, room='metrics')
            
        except Exception as e:
            logger.error(f"Metrics update error: {e}")
            time.sleep(5)


# ── BACKGROUND AGENT MONITOR ──────────────────────────────────────────

def agent_monitor_loop():
    """Background thread to monitor agent mails and broadcast updates"""
    last_mail_count = 0
    
    while True:
        try:
            time.sleep(3)  # Check every 3 seconds
            inbox = ceo_agent.receive_agent_mails()
            current_count = len(inbox.get('mails', []))
            
            if current_count != last_mail_count:
                socketio.emit('dashboard_update', {
                    'type': 'new_mail',
                    'data': inbox,
                    'new_mail_count': current_count - last_mail_count,
                    'timestamp': datetime.utcnow().isoformat()
                }, room='dashboard')
                last_mail_count = current_count
                
        except Exception as e:
            logger.error(f"Agent monitor error: {e}")
            time.sleep(3)


# ── ROUTES ────────────────────────────────────────────────────────────

@app.route('/')
def home():
    return jsonify({
        "message": "SupportAI Real-Time API",
        "websocket": "Enabled at /socket.io",
        "endpoints": {
            "/dashboard": "Real-time CEO dashboard",
            "/agents-dashboard": "Agent mail system dashboard",
            "/metrics-view": "Live metrics viewer"
        }
    })


@app.route('/dashboard')
def dashboard():
    """Real-time CEO dashboard"""
    from flask import send_file
    return send_file('static/dashboard.html')


@app.route('/agents-dashboard')
def agents_dashboard():
    """Real-time agent mail dashboard"""
    from flask import send_file
    return send_file('static/agents_dashboard.html')


@app.route('/metrics-view')
def metrics_view():
    """Real-time metrics viewer"""
    from flask import send_file
    return send_file('static/metrics_view.html')


@app.route('/classify-realtime')
def classify_realtime():
    """Real-time classifier with WebSocket"""
    from flask import send_file
    return send_file('static/classify_realtime.html')


@app.route('/ceo_send_all.html')
def ceo_send_all():
    """CEO send email to all agents page"""
    from flask import send_file
    return send_file('static/ceo_send_all.html')


# ── INIT ──────────────────────────────────────────────────────────────

if __name__ == '__main__':
    print("=" * 60)
    print("SupportAI Real-Time Server")
    print("=" * 60)
    print(f"Starting on http://127.0.0.1:5001")
    print(f"WebSocket: Enabled")
    print(f"Dashboard: http://127.0.0.1:5001/dashboard")
    print(f"Agents: http://127.0.0.1:5001/agents-dashboard")
    print(f"Metrics: http://127.0.0.1:5001/metrics-view")
    print("=" * 60)
    
    # Start background threads
    metrics_thread = threading.Thread(target=metrics_update_loop, daemon=True)
    metrics_thread.start()
    
    agent_thread = threading.Thread(target=agent_monitor_loop, daemon=True)
    agent_thread.start()
    
    # Run with eventlet for production, threading for development
    socketio.run(app, host='0.0.0.0', port=5001, debug=True, allow_unsafe_werkzeug=True)
