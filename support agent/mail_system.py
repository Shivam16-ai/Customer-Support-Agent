"""
Inter-Agent Mail System — PostgreSQL backend
Agents send work reports to CEO Agent.
CEO Agent validates completion and sends control commands.

Driver: psycopg2-binary  (pip install psycopg2-binary)
"""
from dataclasses import dataclass, asdict, field
from datetime import datetime
from typing import List, Dict, Optional
from enum import Enum
import json
import logging
from mysql_config import get_mysql_connection   # returns a psycopg2 connection

logger = logging.getLogger(__name__)


# ── enums ────────────────────────────────────────────────────────────────────

class MailStatus(Enum):
    PENDING          = "pending"
    RECEIVED         = "received"
    REVIEWED         = "reviewed"
    APPROVED         = "approved"
    REJECTED         = "rejected"
    ACTION_REQUIRED  = "action_required"


class MailType(Enum):
    WORK_REPORT       = "work_report"
    CEO_COMMAND       = "ceo_command"
    WORK_VERIFICATION = "work_verification"
    CONTROL_REQUEST   = "control_request"
    STATUS_UPDATE     = "status_update"


# ── data class ───────────────────────────────────────────────────────────────

@dataclass
class Mail:
    """Represents a message between agents."""
    mail_id:             str
    sender:              str
    recipient:           str
    subject:             str
    body:                str
    mail_type:           str
    status:              str
    priority:            str
    work_completed:      bool = False
    work_verified:       bool = False
    verification_notes:  str  = ""
    metrics:             Dict = field(default_factory=dict)
    recommendations:     str  = ""
    timestamp:           str  = ""
    received_timestamp:  str  = ""
    reviewed_timestamp:  str  = ""
    attachments:         List[str] = field(default_factory=list)

    def to_dict(self):
        d = asdict(self)
        d["timestamp"] = d["timestamp"] or datetime.utcnow().isoformat()
        return d


# ── helper ───────────────────────────────────────────────────────────────────

def _dict_cursor(conn):
    from psycopg2.extras import RealDictCursor
    return conn.cursor(cursor_factory=RealDictCursor)


def _parse_mail(row: dict) -> dict:
    """Convert raw DB row to a clean mail dict."""
    mail = dict(row)
    # metrics / attachments are stored as JSON text
    if isinstance(mail.get("metrics"), str):
        try:
            mail["metrics"] = json.loads(mail["metrics"])
        except Exception:
            mail["metrics"] = {}
    if isinstance(mail.get("attachments"), str):
        try:
            mail["attachments"] = json.loads(mail["attachments"])
        except Exception:
            mail["attachments"] = []
    mail["work_completed"] = bool(mail.get("work_completed", 0))
    mail["work_verified"]  = bool(mail.get("work_verified", 0))
    return mail


# ── database class ───────────────────────────────────────────────────────────

class MailDatabase:
    """PostgreSQL-backed store for all agent mails."""

    def __init__(self, db_name: str = "support_agent"):
        self.db_name = db_name
        self._init_db()

    # ── schema ───────────────────────────────────────────────────

    def _init_db(self):
        try:
            conn = get_mysql_connection()
            cur  = conn.cursor()

            # mails
            cur.execute("""
                CREATE TABLE IF NOT EXISTS mails (
                    mail_id             VARCHAR(255) PRIMARY KEY,
                    sender              VARCHAR(100) NOT NULL,
                    recipient           VARCHAR(100) NOT NULL,
                    subject             TEXT         NOT NULL,
                    body                TEXT         NOT NULL,
                    mail_type           VARCHAR(50)  NOT NULL,
                    status              VARCHAR(50)  NOT NULL,
                    priority            VARCHAR(50)  NOT NULL,
                    work_completed      INT          NOT NULL DEFAULT 0,
                    work_verified       INT          NOT NULL DEFAULT 0,
                    verification_notes  TEXT,
                    metrics             TEXT,
                    recommendations     TEXT,
                    timestamp           VARCHAR(50)  NOT NULL,
                    received_timestamp  VARCHAR(50),
                    reviewed_timestamp  VARCHAR(50),
                    attachments         TEXT,
                    created_at          TIMESTAMP DEFAULT NOW()
                )
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_mails_sender    ON mails (sender)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_mails_recipient ON mails (recipient)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_mails_status    ON mails (status)")

            # mail_history
            cur.execute("""
                CREATE TABLE IF NOT EXISTS mail_history (
                    history_id    SERIAL PRIMARY KEY,
                    mail_id       VARCHAR(255) NOT NULL REFERENCES mails(mail_id),
                    old_status    VARCHAR(50)  NOT NULL,
                    new_status    VARCHAR(50)  NOT NULL,
                    changed_by    VARCHAR(100) NOT NULL,
                    change_reason TEXT,
                    timestamp     VARCHAR(50)  NOT NULL
                )
            """)

            # agent_inbox
            cur.execute("""
                CREATE TABLE IF NOT EXISTS agent_inbox (
                    inbox_id             SERIAL PRIMARY KEY,
                    agent_name           VARCHAR(100) NOT NULL UNIQUE,
                    total_mails          INT DEFAULT 0,
                    unread_mails         INT DEFAULT 0,
                    high_priority_count  INT DEFAULT 0,
                    last_mail_timestamp  VARCHAR(50)
                )
            """)

            conn.commit()
            cur.close()
            conn.close()
            logger.info("✅ Mail database initialised (PostgreSQL)")
        except Exception as e:
            logger.error(f"❌ Error initialising mail database: {e}")
            raise

    # ── send ─────────────────────────────────────────────────────

    def send_mail(self, mail: Mail) -> bool:
        try:
            conn = get_mysql_connection()
            cur  = conn.cursor()

            mail.timestamp = mail.timestamp or datetime.utcnow().isoformat()
            mail.mail_id   = mail.mail_id   or f"MAIL_{datetime.utcnow().timestamp()}"

            cur.execute("""
                INSERT INTO mails (
                    mail_id, sender, recipient, subject, body,
                    mail_type, status, priority,
                    work_completed, work_verified, verification_notes,
                    metrics, recommendations,
                    timestamp, received_timestamp, reviewed_timestamp, attachments
                ) VALUES (
                    %s, %s, %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s,
                    %s, %s,
                    %s, %s, %s, %s
                )
                ON CONFLICT (mail_id) DO NOTHING
            """, (
                mail.mail_id, mail.sender, mail.recipient, mail.subject, mail.body,
                mail.mail_type, mail.status, mail.priority,
                int(mail.work_completed), int(mail.work_verified), mail.verification_notes,
                json.dumps(mail.metrics), mail.recommendations,
                mail.timestamp, mail.received_timestamp,
                mail.reviewed_timestamp, json.dumps(mail.attachments),
            ))

            # upsert agent_inbox
            is_high = 1 if mail.priority == "High" else 0
            cur.execute("""
                INSERT INTO agent_inbox (agent_name, total_mails, unread_mails, high_priority_count, last_mail_timestamp)
                VALUES (%s, 1, 1, %s, %s)
                ON CONFLICT (agent_name) DO UPDATE SET
                    total_mails         = agent_inbox.total_mails + 1,
                    unread_mails        = agent_inbox.unread_mails + 1,
                    high_priority_count = agent_inbox.high_priority_count + EXCLUDED.high_priority_count,
                    last_mail_timestamp = EXCLUDED.last_mail_timestamp
            """, (mail.recipient, is_high, mail.timestamp))

            # history
            cur.execute("""
                INSERT INTO mail_history (mail_id, old_status, new_status, changed_by, change_reason, timestamp)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (mail.mail_id, "new", mail.status, mail.sender, "Mail sent",
                  datetime.utcnow().isoformat()))

            conn.commit()
            cur.close()
            conn.close()
            logger.info(f"Mail {mail.mail_id}: {mail.sender} → {mail.recipient}")
            return True
        except Exception as e:
            logger.error(f"Error sending mail: {e}")
            return False

    # ── inbox ────────────────────────────────────────────────────

    def get_inbox(self, agent_name: str) -> Dict:
        try:
            conn = get_mysql_connection()
            cur  = _dict_cursor(conn)

            cur.execute(
                "SELECT * FROM mails WHERE recipient = %s ORDER BY timestamp DESC",
                (agent_name,),
            )
            mails = [_parse_mail(r) for r in cur.fetchall()]

            cur.execute(
                "SELECT * FROM agent_inbox WHERE agent_name = %s", (agent_name,)
            )
            row = cur.fetchone()
            inbox_stats = dict(row) if row else {}
            inbox_stats["mails"] = mails

            cur.close()
            conn.close()
            return inbox_stats
        except Exception as e:
            logger.error(f"Error retrieving inbox for {agent_name}: {e}")
            return {}

    # ── sent ─────────────────────────────────────────────────────

    def get_sent_mails(self, agent_name: str, limit: int = 50) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur  = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM mails WHERE sender = %s ORDER BY timestamp DESC LIMIT %s",
                (agent_name, limit),
            )
            mails = [_parse_mail(r) for r in cur.fetchall()]
            cur.close()
            conn.close()
            return mails
        except Exception as e:
            logger.error(f"Error retrieving sent mails for {agent_name}: {e}")
            return []

    # ── update status ────────────────────────────────────────────

    def update_mail_status(
        self,
        mail_id: str,
        new_status: str,
        reviewer: str = "CEO Agent",
        verification_notes: str = "",
        work_verified: bool = False,
    ) -> bool:
        try:
            conn = get_mysql_connection()
            cur  = conn.cursor()

            cur.execute("SELECT status FROM mails WHERE mail_id = %s", (mail_id,))
            row = cur.fetchone()
            old_status = row[0] if row else "unknown"

            cur.execute("""
                UPDATE mails
                SET status             = %s,
                    reviewed_timestamp = %s,
                    verification_notes = %s,
                    work_verified      = %s
                WHERE mail_id = %s
            """, (new_status, datetime.utcnow().isoformat(),
                  verification_notes, int(work_verified), mail_id))

            cur.execute("""
                INSERT INTO mail_history (mail_id, old_status, new_status, changed_by, change_reason, timestamp)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (mail_id, old_status, new_status, reviewer,
                  "Status updated by CEO", datetime.utcnow().isoformat()))

            conn.commit()
            cur.close()
            conn.close()
            logger.info(f"Mail {mail_id}: {old_status} → {new_status}")
            return True
        except Exception as e:
            logger.error(f"Error updating mail status: {e}")
            return False

    # ── CEO dashboard ────────────────────────────────────────────

    def get_ceo_dashboard(self) -> Dict:
        try:
            conn = get_mysql_connection()
            cur  = _dict_cursor(conn)

            cur.execute("""
                SELECT * FROM mails
                WHERE recipient = 'CEO Agent' AND priority = 'High'
                ORDER BY timestamp DESC LIMIT 10
            """)
            high_priority = [_parse_mail(r) for r in cur.fetchall()]

            cur.execute("""
                SELECT * FROM mails
                WHERE recipient = 'CEO Agent'
                  AND work_verified = 0
                  AND mail_type = 'work_report'
                ORDER BY timestamp DESC LIMIT 10
            """)
            unverified_work = [_parse_mail(r) for r in cur.fetchall()]

            cur.execute("""
                SELECT sender,
                       COUNT(*) AS total,
                       SUM(CASE WHEN work_completed = 1 THEN 1 ELSE 0 END) AS completed,
                       SUM(CASE WHEN work_verified  = 1 THEN 1 ELSE 0 END) AS verified
                FROM mails
                WHERE mail_type = 'work_report'
                GROUP BY sender
            """)
            work_summary = [dict(r) for r in cur.fetchall()]

            # plain cursor for aggregation
            cur2 = conn.cursor()
            cur2.execute("""
                SELECT status, COUNT(*) FROM mails
                WHERE recipient = 'CEO Agent'
                GROUP BY status
            """)
            status_dist = {r[0]: r[1] for r in cur2.fetchall()}
            cur2.close()

            cur.close()
            conn.close()

            return {
                "total_high_priority":      len(high_priority),
                "high_priority_mails":      high_priority,
                "unverified_work_count":    len(unverified_work),
                "unverified_work":          unverified_work,
                "work_completion_summary":  work_summary,
                "status_distribution":      status_dist,
            }
        except Exception as e:
            logger.error(f"Error getting CEO dashboard: {e}")
            return {}

    # ── mail history ─────────────────────────────────────────────

    def get_mail_history(self, mail_id: str) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur  = _dict_cursor(conn)
            cur.execute(
                "SELECT * FROM mail_history WHERE mail_id = %s ORDER BY timestamp ASC",
                (mail_id,),
            )
            history = [dict(r) for r in cur.fetchall()]
            cur.close()
            conn.close()
            return history
        except Exception as e:
            logger.error(f"Error retrieving mail history: {e}")
            return []

    # ── search ───────────────────────────────────────────────────

    def search_mails(self, query: str, agent_name: str = None) -> List[Dict]:
        try:
            conn = get_mysql_connection()
            cur  = _dict_cursor(conn)
            pattern = f"%{query}%"

            if agent_name:
                cur.execute("""
                    SELECT * FROM mails
                    WHERE (recipient = %s OR sender = %s)
                      AND (subject ILIKE %s OR body ILIKE %s)
                    ORDER BY timestamp DESC
                """, (agent_name, agent_name, pattern, pattern))
            else:
                cur.execute("""
                    SELECT * FROM mails
                    WHERE subject ILIKE %s OR body ILIKE %s
                    ORDER BY timestamp DESC
                """, (pattern, pattern))

            mails = [_parse_mail(r) for r in cur.fetchall()]
            cur.close()
            conn.close()
            return mails
        except Exception as e:
            logger.error(f"Error searching mails: {e}")
            return []


# ── global instance ──────────────────────────────────────────────────────────
mail_db = MailDatabase()
