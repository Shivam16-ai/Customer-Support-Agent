@echo off
REM Mail System Startup Script for Windows

echo.
echo ================================================================================
echo             CEO AGENT MAIL INBOX SYSTEM - STARTUP SCRIPT
echo ================================================================================
echo.

REM Check if virtual environment exists
if not exist ".venv" (
    echo [!] Virtual environment not found!
    echo [*] Creating virtual environment...
    python -m venv .venv
)

REM Activate virtual environment
echo [*] Activating virtual environment...
call .venv\Scripts\activate.bat

REM Install dependencies if needed
echo [*] Checking dependencies...
pip install fastapi uvicorn flask 2>nul

echo.
echo ================================================================================
echo                        STARTUP OPTIONS
echo ================================================================================
echo.
echo Choose an option to start the mail system:
echo.
echo   [1] FastAPI Server (RECOMMENDED - Port 8000)
echo   [2] Flask Server (Port 5000)
echo   [3] Run Agent Test First (Test mail system)
echo   [4] Exit
echo.

set /p choice="Enter your choice (1-4): "

if "%choice%"=="1" (
    echo.
    echo [*] Starting FastAPI server...
    echo [*] Access dashboard at: http://127.0.0.1:8000/mail-inbox
    echo.
    uvicorn main:app --reload --host 127.0.0.1 --port 8000
) else if "%choice%"=="2" (
    echo.
    echo [*] Starting Flask server...
    echo [*] Access dashboard at: http://127.0.0.1:5000/mail-inbox
    echo.
    python app.py
) else if "%choice%"=="3" (
    echo.
    echo [*] Running agent mail system test...
    echo.
    python test_agents_mail_system.py
    echo.
    echo [*] Test completed. Now starting FastAPI server...
    echo [*] Access dashboard at: http://127.0.0.1:8000/mail-inbox
    echo.
    uvicorn main:app --reload --host 127.0.0.1 --port 8000
) else (
    echo [*] Exiting...
    exit /b 0
)
