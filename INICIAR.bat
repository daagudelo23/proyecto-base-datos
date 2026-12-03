@echo off
rem Doble clic para encender RutasVenezuela (PostgreSQL + API + web) y abrir el navegador.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar_todo.ps1"
if errorlevel 1 pause
