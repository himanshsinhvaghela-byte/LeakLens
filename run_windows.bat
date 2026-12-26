@echo off
cd /d "%~dp0"
if not exist .venv py -m venv .venv || python -m venv .venv
call .venv\Scripts\activate.bat
pip install -q -r requirements.txt || (pause & exit /b 1)
start "" http://127.0.0.1:5000
python app.py
pause
