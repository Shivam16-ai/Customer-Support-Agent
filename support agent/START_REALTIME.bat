@echo off
echo ========================================
echo SupportAI Real-Time Server
echo ========================================
echo.
echo Installing dependencies...
pip install -r requirements.txt
echo.
echo Starting real-time server on http://127.0.0.1:5001
echo.
python realtime_server.py
pause
