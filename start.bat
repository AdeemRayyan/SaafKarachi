@echo off
cd /d "%~dp0"
call npx --yes vercel@latest login
call npx --yes vercel@latest dev
pause
