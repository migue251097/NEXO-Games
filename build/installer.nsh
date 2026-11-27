!macro customUnInstall
  ${ifNot} ${isUpdated}
    RMDir /r "$LOCALAPPDATA\nexo-games-updater"
  ${endIf}
!macroend
