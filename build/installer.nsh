; Inicialização automática com o Windows, conforme o tipo de instalação escolhido.
;  - "Para todos os usuários" -> HKLM (todo usuário da máquina abre o app ao entrar)
;  - "Somente para mim"       -> HKCU (só o usuário que instalou)
!macro customInstall
  ${if} $installMode == "all"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Run" "MinhasTarefas" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  ${else}
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "MinhasTarefas" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  ${endif}
!macroend

!macro customUnInstall
  DeleteRegValue HKLM "Software\Microsoft\Windows\CurrentVersion\Run" "MinhasTarefas"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "MinhasTarefas"
!macroend
