; NSIS 安装前清理旧 Squirrel 安装（%LOCALAPPDATA%\ai_win）
!macro customInit
  nsExec::ExecToLog 'taskkill /F /IM ai-win.exe'
  Pop $0
  IfFileExists "$LOCALAPPDATA\ai_win\Update.exe" 0 +2
    nsExec::ExecToLog '"$LOCALAPPDATA\ai_win\Update.exe" --uninstall -s'
!macroend
