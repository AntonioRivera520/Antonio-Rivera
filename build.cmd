@echo off
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /out:Downfield.exe /resource:index.html,index.html Downfield.cs
if errorlevel 1 pause
