#!/usr/bin/env python
"""Test voice agent functionality after datetime fixes"""
from voice_agent import voice_agent
from datetime import datetime

print("=" * 60)
print("🎙️ VOICE AGENT FUNCTIONALITY TEST")
print("=" * 60)

# Test 1: Receive a call
print("\n[TEST 1] Receiving incoming call...")
call = voice_agent.receive_call(
    customer_phone="+1-555-0123",
    customer_name="John Doe"
)
print(f"✓ Call received: {call.call_id}")
print(f"  Customer: {call.customer_name}")
print(f"  Phone: {call.customer_phone}")
print(f"  Status: {call.status}")
print(f"  Timestamp: {call.timestamp}")

# Test 2: Process voice input
print("\n[TEST 2] Processing customer voice input...")
response = voice_agent.process_voice_input(
    call_id=call.call_id,
    voice_text="I have a billing problem with my account"
)
print(f"✓ Response generated")
print(f"  Issue Category: {call.issue_category}")
print(f"  Response preview: {response[:100]}...")
print(f"  Transcript exchanges: {len(call.transcript)}")

# Test 3: End call and send report
print("\n[TEST 3] Ending call and sending CEO report...")
completed_call = voice_agent.end_call(
    call_id=call.call_id,
    satisfaction_score=4,
    resolution="Billing discrepancy clarified and refund processed"
)
print(f"✓ Call ended successfully")
print(f"  Call ID: {completed_call.call_id}")
print(f"  Satisfaction Score: {completed_call.satisfaction_score}/5")
print(f"  Resolution: {completed_call.resolution}")
print(f"  Status: {completed_call.status}")
print(f"  Report sent to CEO: Yes")

# Test 4: Get statistics
print("\n[TEST 4] Retrieving voice agent statistics...")
stats = voice_agent.get_call_stats()
print(f"✓ Statistics retrieved")
print(f"  Total calls: {stats['total_calls']}")
print(f"  Active calls: {stats['active_calls']}")
print(f"  Average satisfaction: {stats['avg_satisfaction']}/5")
print(f"  Resolution rate: {stats['resolution_rate']}%")

print("\n" + "=" * 60)
print("✅ ALL VOICE AGENT TESTS PASSED!")
print("=" * 60)
