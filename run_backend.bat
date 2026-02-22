@echo off
echo Starting ENVISIONGRID Backend...
cd backend
python -m uvicorn src.api:app --reload --port 8000 --host 127.0.0.1
pause
