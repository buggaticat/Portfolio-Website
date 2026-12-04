@echo off
rem Double-click to open the blog editor. The logic lives in scripts\open-editor.mjs.
cd /d "%~dp0"
node scripts\open-editor.mjs
if errorlevel 1 pause
