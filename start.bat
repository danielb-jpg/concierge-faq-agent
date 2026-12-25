@echo off
cd /d "%~dp0"
if not exist venv (
  echo Creating virtual environment...
  py -m venv venv
)
call venv\Scripts\activate
pip install -r requirements.txt -q
if not exist .env copy .env.example .env >nul
echo.
echo Open http://127.0.0.1:8000 in your browser
echo.
python -m uvicorn app:app --host 127.0.0.1 --port 8000
pause
