"""
PostgreSQL Database handler for tickets, learning logs, and agent events.
Drop-in replacement for the previous MySQL version.

Driver: psycopg2-binary
    pip install psycopg2-binary
"""
import json
from datetime import datetime, timedelta
from typing import Optional, List, Dict
import logging
from mysql_config import get_mysql_connection   # returns a psycopg2 connection

logger = logging.getLogger(__name__)


# ── helper: cursor that returns dicts ───────────────────────────
def _dict_cursor(conn):
    """Return a psycopg2 cursor whose rows come back as plain dicts."""
    from psycopg2.extras import RealDictCursor
    return conn.cursor(cursor_factory=RealDictCursor)


class TicketDatabase:
    """Database handler using PostgreSQL via psycopg2."""

    def __init__(self, db_name: str = "support_agent"):
        self.db_name = db_name
        self.init_database()

    # ── schema creation ─────────────────────────────────────────

    def init_database(self):
        """Create tables if they don't exist."""
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()

            # tickets
            cur.execute("""
                CREATE TABLE IF NOT EXISTS tickets (
                    id                       SERIAL PRIMARY KEY,
                    text                     TEXT NOT NULL,
                    category                 VARCHAR(100) NOT NULL,
                    priority                 VARCHAR(50)  NOT NULL,
                    assigned_team            VARCHAR(100) NOT NULL,
                    category_confidence      FLOAT,
                    priority_confidence      FLOAT,
                    latency_ms               FLOAT,
                    created_at               TIMESTAMP DEFAULT NOW(),
                    status                   VARCHAR(50)  DEFAULT 'open',
                    agent_corrected_category VARCHAR(100),
                    agent_corrected_priority VARCHAR(50),
                    agent_corrected_emotion  VARCHAR(100),
                    feedback_status          VARCHAR(50)  DEFAULT 'pending',
                    emotion                  VARCHAR(100),
                    confidence_level         VARCHAR(50),
                    resolved_at              TIMESTAMP
                )
            """)

            # indexes
            cur.execute("CREATE INDEX IF NOT EXISTS idx_tickets_category       ON tickets (category)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_tickets_priority       ON tickets (priority)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_tickets_status         ON tickets (status)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_tickets_feedback       ON tickets (feedback_status)")

            # learning_log
            cur.execute("""
                CREATE TABLE IF NOT EXISTS learning_log (
                    id              SERIAL PRIMARY KEY,
                    retrained_at    TIMESTAMP DEFAULT NOW(),
                    tickets_used    INT     DEFAULT 0,
                    accuracy_before FLOAT   DEFAULT 0,
                    accuracy_after  FLOAT   DEFAULT 0,
                    category_accuracy FLOAT DEFAULT 0,
                    priority_accuracy FLOAT DEFAULT 0,
                    model_version   INT     DEFAULT 1,
                    triggered_by    VARCHAR(100) DEFAULT 'manual'
                )
            """)

            # trend_alerts
            cur.execute("""
                CREATE TABLE IF NOT EXISTS trend_alerts (
                    id                SERIAL PRIMARY KEY,
                    detected_at       TIMESTAMP DEFAULT NOW(),
                    alert_type        VARCHAR(100) NOT NULL,
                    description       TEXT NOT NULL,
                    category          VARCHAR(100),
                    count             INT     DEFAULT 0,
                    time_window_hours INT     DEFAULT 6,
                    is_acknowledged   INT     DEFAULT 0,
                    severity          VARCHAR(50) DEFAULT 'medium'
                )
            """)

            # agent_events
            cur.execute("""
                CREATE TABLE IF NOT EXISTS agent_events (
                    id                      SERIAL PRIMARY KEY,
                    event_at                TIMESTAMP DEFAULT NOW(),
                    agent_name              VARCHAR(100),
                    ceo_command             TEXT,
                    task_priority           VARCHAR(50),
                    task_description        TEXT,
                    agent_response          TEXT,
                    status                  VARCHAR(50),
                    business_impact         TEXT,
                    recommended_next_action TEXT,
                    agent_emoji             VARCHAR(10),
                    health_score            INT DEFAULT 0
                )
            """)

            # users
            cur.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id                      SERIAL PRIMARY KEY,
                    email                   VARCHAR(255) UNIQUE NOT NULL,
                    password_hash           VARCHAR(255) NOT NULL,
                    name                    VARCHAR(255) NOT NULL,
                    role                    VARCHAR(50)  DEFAULT 'agent',
                    created_at              TIMESTAMP DEFAULT NOW(),
                    updated_at              TIMESTAMP DEFAULT NOW()
                )
            """)

            # Create index on email for faster lookups
            cur.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)")

            conn.commit()
            cur.close()
            conn.close()
            logger.info("✅ PostgreSQL database initialised successfully")

        except Exception as e:
            logger.error(f"❌ Error initialising database: {e}")
            raise

    # ── tickets ─────────────────────────────────────────────────

    def save_ticket(self, ticket_data: Dict) -> int:
        """Insert a classified ticket and return its new id."""
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("""
                INSERT INTO tickets (
                    text, category, priority, assigned_team,
                    category_confidence, priority_confidence, latency_ms,
                    emotion, confidence_level, feedback_status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                ticket_data.get("text"),
                ticket_data.get("category"),
                ticket_data.get("priority"),
                ticket_data.get("assigned_team"),
                ticket_data.get("category_confidence"),
                ticket_data.get("priority_confidence"),
                ticket_data.get("latency_ms"),
                ticket_data.get("emotion"),
                ticket_data.get("confidence_level"),
                "pending",
            ))
            ticket_id = cur.fetchone()[0]
            conn.commit()
            cur.close()
            conn.close()
            logger.info(f"✅ Ticket saved with ID: {ticket_id}")
            return ticket_id
        except Exception as e:
            logger.error(f"❌ Error saving ticket: {e}")
            raise

    def get_ticket(self, ticket_id: int) -> Optional[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute("SELECT * FROM tickets WHERE id = %s", (ticket_id,))
            row = cur.fetchone()
            cur.close()
            conn.close()
            return dict(row) if row else None
        except Exception as e:
            logger.error(f"❌ Error retrieving ticket: {e}")
            raise

    def get_all_tickets(self, limit: int = 100, offset: int = 0) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM tickets ORDER BY created_at DESC LIMIT %s OFFSET %s",
                (limit, offset),
            )
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error retrieving tickets: {e}")
            raise

    def get_tickets_by_category(self, category: str) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM tickets WHERE category = %s ORDER BY created_at DESC",
                (category,),
            )
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error retrieving tickets by category: {e}")
            raise

    def get_tickets_by_priority(self, priority: str) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM tickets WHERE priority = %s ORDER BY created_at DESC",
                (priority,),
            )
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error retrieving tickets by priority: {e}")
            raise

    def update_ticket_status(self, ticket_id: int, status: str) -> bool:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute(
                "UPDATE tickets SET status = %s WHERE id = %s",
                (status, ticket_id),
            )
            affected = cur.rowcount
            conn.commit()
            cur.close()
            conn.close()
            return affected > 0
        except Exception as e:
            logger.error(f"❌ Error updating ticket status: {e}")
            raise

    def get_statistics(self) -> Dict:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()

            cur.execute("SELECT COUNT(*) FROM tickets")
            total_tickets = cur.fetchone()[0]

            cur.execute("SELECT category, COUNT(*) FROM tickets GROUP BY category")
            by_category = {r[0]: r[1] for r in cur.fetchall()}

            cur.execute("SELECT priority, COUNT(*) FROM tickets GROUP BY priority")
            by_priority = {r[0]: r[1] for r in cur.fetchall()}

            cur.execute("SELECT status, COUNT(*) FROM tickets GROUP BY status")
            by_status = {r[0]: r[1] for r in cur.fetchall()}

            cur.execute("SELECT AVG(latency_ms) FROM tickets")
            avg_latency = cur.fetchone()[0] or 0

            cur.close()
            conn.close()
            return {
                "total_tickets": total_tickets,
                "by_category": by_category,
                "by_priority": by_priority,
                "by_status": by_status,
                "avg_latency_ms": round(avg_latency, 2),
            }
        except Exception as e:
            logger.error(f"❌ Error getting statistics: {e}")
            raise

    # ── feedback / auto-learning ─────────────────────────────────

    def save_feedback(
        self,
        ticket_id: int,
        feedback_status: str,
        corrected_category: str = None,
        corrected_priority: str = None,
        corrected_emotion: str = None,
    ) -> bool:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("""
                UPDATE tickets SET
                    feedback_status          = %s,
                    agent_corrected_category = %s,
                    agent_corrected_priority = %s,
                    agent_corrected_emotion  = %s,
                    resolved_at              = NOW()
                WHERE id = %s
            """, (feedback_status, corrected_category, corrected_priority,
                  corrected_emotion, ticket_id))
            affected = cur.rowcount
            conn.commit()
            cur.close()
            conn.close()
            return affected > 0
        except Exception as e:
            logger.error(f"❌ Error saving feedback: {e}")
            raise

    def get_validated_tickets(self) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute("""
                SELECT * FROM tickets
                WHERE feedback_status IN ('approved', 'corrected')
                ORDER BY resolved_at DESC
            """)
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error fetching validated tickets: {e}")
            raise

    def get_pending_review_tickets(self, limit: int = 50) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute("""
                SELECT * FROM tickets
                WHERE feedback_status = 'pending'
                ORDER BY
                    CASE confidence_level
                        WHEN 'Low'    THEN 1
                        WHEN 'Medium' THEN 2
                        WHEN 'High'   THEN 3
                        ELSE 4
                    END,
                    created_at DESC
                LIMIT %s
            """, (limit,))
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error fetching pending review tickets: {e}")
            raise

    def get_feedback_counts(self) -> Dict:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("SELECT feedback_status, COUNT(*) FROM tickets GROUP BY feedback_status")
            result = {r[0]: r[1] for r in cur.fetchall()}
            cur.close()
            conn.close()
            return result
        except Exception as e:
            logger.error(f"❌ Error getting feedback counts: {e}")
            raise

    # ── learning log ─────────────────────────────────────────────

    def save_learning_log(self, log_data: Dict) -> int:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("""
                INSERT INTO learning_log (
                    tickets_used, accuracy_before, accuracy_after,
                    category_accuracy, priority_accuracy, model_version, triggered_by
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                log_data.get("tickets_used", 0),
                log_data.get("accuracy_before", 0),
                log_data.get("accuracy_after", 0),
                log_data.get("category_accuracy", 0),
                log_data.get("priority_accuracy", 0),
                log_data.get("model_version", 1),
                log_data.get("triggered_by", "manual"),
            ))
            log_id = cur.fetchone()[0]
            conn.commit()
            cur.close()
            conn.close()
            return log_id
        except Exception as e:
            logger.error(f"❌ Error saving learning log: {e}")
            raise

    def get_learning_logs(self, limit: int = 20) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM learning_log ORDER BY retrained_at DESC LIMIT %s",
                (limit,),
            )
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error getting learning logs: {e}")
            raise

    def get_latest_model_version(self) -> int:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("SELECT MAX(model_version) FROM learning_log")
            result = cur.fetchone()[0]
            cur.close()
            conn.close()
            return result or 1
        except Exception:
            return 1

    # ── trend alerts ─────────────────────────────────────────────

    def save_trend_alert(self, alert_data: Dict) -> int:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("""
                INSERT INTO trend_alerts (
                    alert_type, description, category, count,
                    time_window_hours, severity
                ) VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                alert_data.get("alert_type", "category_spike"),
                alert_data.get("description", ""),
                alert_data.get("category"),
                alert_data.get("count", 0),
                alert_data.get("time_window_hours", 6),
                alert_data.get("severity", "medium"),
            ))
            alert_id = cur.fetchone()[0]
            conn.commit()
            cur.close()
            conn.close()
            return alert_id
        except Exception as e:
            logger.error(f"❌ Error saving trend alert: {e}")
            raise

    def get_trend_alerts(self, include_acknowledged: bool = False) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            if include_acknowledged:
                cur.execute("SELECT * FROM trend_alerts ORDER BY detected_at DESC LIMIT 50")
            else:
                cur.execute(
                    "SELECT * FROM trend_alerts WHERE is_acknowledged = 0 ORDER BY detected_at DESC LIMIT 50"
                )
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error getting trend alerts: {e}")
            raise

    def acknowledge_trend_alert(self, alert_id: int) -> bool:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute(
                "UPDATE trend_alerts SET is_acknowledged = 1 WHERE id = %s", (alert_id,)
            )
            affected = cur.rowcount
            conn.commit()
            cur.close()
            conn.close()
            return affected > 0
        except Exception as e:
            logger.error(f"❌ Error acknowledging trend alert: {e}")
            raise

    def get_category_distribution(self, hours: int = 6) -> Dict:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cutoff = datetime.utcnow() - timedelta(hours=hours)
            cur.execute("""
                SELECT category, COUNT(*) AS cnt
                FROM tickets
                WHERE created_at >= %s
                GROUP BY category
            """, (cutoff,))
            result = {r[0]: r[1] for r in cur.fetchall()}
            cur.close()
            conn.close()
            return result
        except Exception as e:
            logger.error(f"❌ Error getting category distribution: {e}")
            raise

    def get_learning_analytics(self) -> Dict:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()

            cur.execute("SELECT COUNT(*) FROM tickets")
            total = cur.fetchone()[0]

            cur.execute("SELECT feedback_status, COUNT(*) FROM tickets GROUP BY feedback_status")
            feedback = {r[0]: r[1] for r in cur.fetchall()}
            validated = feedback.get("approved", 0) + feedback.get("corrected", 0)

            cur.execute("SELECT category, COUNT(*) FROM tickets GROUP BY category")
            categories = {r[0]: r[1] for r in cur.fetchall()}

            cur.execute("SELECT priority, COUNT(*) FROM tickets GROUP BY priority")
            priorities = {r[0]: r[1] for r in cur.fetchall()}

            cur.execute("SELECT confidence_level, COUNT(*) FROM tickets GROUP BY confidence_level")
            confidence_dist = {r[0]: r[1] for r in cur.fetchall()}

            cur.execute("SELECT AVG(category_confidence) FROM tickets")
            avg_cat_conf = cur.fetchone()[0] or 0

            cur.execute("SELECT AVG(priority_confidence) FROM tickets")
            avg_pri_conf = cur.fetchone()[0] or 0

            cur.execute("SELECT COUNT(*) FROM learning_log")
            retrain_count = cur.fetchone()[0]

            cur.execute("SELECT MAX(model_version) FROM learning_log")
            model_version = cur.fetchone()[0] or 1

            cur.execute("SELECT COUNT(*) FROM trend_alerts WHERE is_acknowledged = 0")
            active_alerts = cur.fetchone()[0]

            # top recurring complaints
            cur.execute("""
                SELECT SUBSTRING(text, 1, 80) AS snippet, category, COUNT(*) AS cnt
                FROM tickets
                GROUP BY snippet, category
                ORDER BY cnt DESC
                LIMIT 10
            """)
            top_complaints = [
                {"text": r[0], "category": r[1], "count": r[2]}
                for r in cur.fetchall()
            ]

            # recent learning logs
            log_cur = _dict_cursor(conn)
            log_cur.execute(
                "SELECT * FROM learning_log ORDER BY retrained_at DESC LIMIT 10"
            )
            logs = [dict(r) for r in log_cur.fetchall()]
            log_cur.close()

            accuracy_history = [
                {
                    "date": str(log.get("retrained_at", "")),
                    "category_accuracy": log.get("category_accuracy", 0),
                    "priority_accuracy": log.get("priority_accuracy", 0),
                    "overall": log.get("accuracy_after", 0),
                    "version": log.get("model_version", 1),
                }
                for log in logs
            ]

            cur.close()
            conn.close()

            return {
                "total_tickets": total,
                "validated_tickets": validated,
                "feedback_breakdown": feedback,
                "categories": categories,
                "priorities": priorities,
                "confidence_distribution": confidence_dist,
                "avg_category_confidence": round(avg_cat_conf, 3),
                "avg_priority_confidence": round(avg_pri_conf, 3),
                "retrain_count": retrain_count,
                "model_version": model_version,
                "learning_logs": logs,
                "accuracy_history": accuracy_history,
                "active_alerts": active_alerts,
                "top_complaints": top_complaints,
            }
        except Exception as e:
            logger.error(f"❌ Error getting learning analytics: {e}")
            raise

    # ── agent events ─────────────────────────────────────────────

    def save_agent_event(self, event: dict, health_score: int = 0) -> int:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute("""
                INSERT INTO agent_events (
                    agent_name, ceo_command, task_priority, task_description,
                    agent_response, status, business_impact,
                    recommended_next_action, agent_emoji, health_score
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                event.get("assigned_department"),
                event.get("ceo_command"),
                event.get("task_priority"),
                event.get("task_description"),
                event.get("agent_response"),
                event.get("status"),
                event.get("business_impact"),
                event.get("recommended_next_action"),
                event.get("agent_emoji", "🤖"),
                health_score,
            ))
            eid = cur.fetchone()[0]
            conn.commit()
            cur.close()
            conn.close()
            return eid
        except Exception as e:
            logger.error(f"❌ Error saving agent event: {e}")
            raise

    def get_agent_events(self, limit: int = 50) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM agent_events ORDER BY event_at DESC LIMIT %s", (limit,)
            )
            rows = cur.fetchall()
            cur.close()
            conn.close()
            return [dict(r) for r in rows]
        except Exception as e:
            logger.error(f"❌ Error getting agent events: {e}")
            raise

    def get_fraud_stats(self) -> dict:
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()

            cur.execute("SELECT COUNT(*) FROM tickets WHERE feedback_status = 'rejected'")
            fraudulent = cur.fetchone()[0]

            cur.execute(
                "SELECT COUNT(*) FROM tickets WHERE confidence_level = 'Low' AND feedback_status = 'pending'"
            )
            suspicious = cur.fetchone()[0]

            cur.execute(
                "SELECT COUNT(*) FROM tickets WHERE category = 'Spam' "
                "OR LOWER(text) LIKE '%buy now%' OR LOWER(text) LIKE '%click here%'"
            )
            spam = cur.fetchone()[0]

            cur.execute("SELECT COUNT(*) FROM tickets WHERE LOWER(text) LIKE '%refund%'")
            refund_patterns = cur.fetchone()[0]

            cur.execute("SELECT COUNT(*) FROM tickets WHERE emotion = 'Furious'")
            furious = cur.fetchone()[0]

            cur.execute("SELECT COUNT(*) FROM tickets WHERE emotion = 'Frustrated'")
            frustrated = cur.fetchone()[0]

            cur.execute("SELECT COUNT(*) FROM tickets WHERE emotion = 'Positive'")
            positive = cur.fetchone()[0]

            cur.close()
            conn.close()

            return {
                "fraudulent": fraudulent,
                "suspicious": suspicious,
                "spam": spam,
                "refund_patterns": refund_patterns,
                "furious_count": furious,
                "frustrated_count": frustrated,
                "positive_count": positive,
            }
        except Exception as e:
            logger.error(f"❌ Error getting fraud stats: {e}")
            return {}

    # ── user management ─────────────────────────────────────────

    def register_user(self, email: str, password_hash: str, name: str, role: str = "agent") -> dict:
        """Register a new user. Returns user data if successful."""
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            
            # Check if email already exists
            cur.execute("SELECT id FROM users WHERE email = %s", (email.lower().strip(),))
            if cur.fetchone():
                cur.close()
                conn.close()
                return {"success": False, "error": "Email already registered"}
            
            # Insert new user
            cur.execute("""
                INSERT INTO users (email, password_hash, name, role)
                VALUES (%s, %s, %s, %s)
                RETURNING id, email, name, role, created_at
            """, (email.lower().strip(), password_hash, name, role))
            
            row = cur.fetchone()
            if row:
                user_id, user_email, user_name, user_role, created_at = row
                conn.commit()
                logger.info(f"✅ User registered: {user_email}")
                return {
                    "success": True,
                    "user": {
                        "id": user_id,
                        "email": user_email,
                        "name": user_name,
                        "role": user_role,
                        "created_at": str(created_at)
                    }
                }
            
            conn.close()
            return {"success": False, "error": "Registration failed"}
        except Exception as e:
            logger.error(f"❌ Error registering user: {e}")
            return {"success": False, "error": str(e)}

    def get_user_by_email(self, email: str) -> Optional[Dict]:
        """Retrieve user by email."""
        try:
            conn = get_mysql_connection()
            cur = _dict_cursor(conn)
            cur.execute("SELECT id, email, password_hash, name, role FROM users WHERE email = %s", 
                       (email.lower().strip(),))
            row = cur.fetchone()
            cur.close()
            conn.close()
            return dict(row) if row else None
        except Exception as e:
            logger.error(f"❌ Error retrieving user: {e}")
            return None

    def user_exists(self, email: str) -> bool:
        """Check if user exists."""
        return self.get_user_by_email(email) is not None

    def update_user_password(self, email: str, new_password_hash: str) -> bool:
        """Update user password."""
        try:
            conn = get_mysql_connection()
            cur = conn.cursor()
            cur.execute(
                "UPDATE users SET password_hash = %s, updated_at = NOW() WHERE email = %s",
                (new_password_hash, email.lower().strip())
            )
            affected = cur.rowcount
            conn.commit()
            cur.close()
            conn.close()
            return affected > 0
        except Exception as e:
            logger.error(f"❌ Error updating password: {e}")
            return False
