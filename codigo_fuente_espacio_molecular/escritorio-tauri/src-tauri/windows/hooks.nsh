; Ganchos del instalador de Espacio Molecular 3D (Tauri). © 2026 Sebastián Ramírez · Todos los derechos reservados.
; Tauri incluye este archivo ANTES de sus páginas: por eso aquí se pueden cambiar los textos de bienvenida.
; Los textos están en windows\Spanish.nsh (se usan con $(nombre), que se resuelve al abrir el instalador).
; Este archivo va en UTF-8 con BOM.

; Clave de desinstalación de la versión anterior (Electron, instalador propio de la versión 1.0.x)
!define EM3D_CLAVE_ANTERIOR "Software\Microsoft\Windows\CurrentVersion\Uninstall\EspacioMolecular3D"
!define EM3D_DESINSTALADOR_ANTERIOR "Desinstalar Espacio Molecular 3D.exe"

; ---------- página de bienvenida: el mismo texto de antes, con el ajuste aprobado ----------
!define MUI_WELCOMEPAGE_TITLE "$(em3dBienvenidaTitulo)"
!define MUI_WELCOMEPAGE_TEXT "$(em3dBienvenida)"
; al apretar Siguiente en la bienvenida: aviso si hay una versión anterior (para guardar lo construido antes)
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE Em3dAvisoAnterior

Function Em3dAvisoAnterior
  ReadRegStr $0 HKCU "${EM3D_CLAVE_ANTERIOR}" "UninstallString"
  StrCmp $0 "" em3d_sin_anterior
  MessageBox MB_OKCANCEL|MB_ICONINFORMATION "$(em3dAvisoAnterior)" /SD IDOK IDOK em3d_sin_anterior
  Quit
  em3d_sin_anterior:
FunctionEnd

; ---------- si esta app está abierta, se pide cerrarla (como el instalador anterior; así guarda lo construido) ----------
; Su ventana tiene la clase propia "EspacioMolecular3D" (tauri.conf.json → windowClassname).
!macro EM3D_ESPERAR_CIERRE
  Push $R3
  ${Do}
    FindWindow $R3 "EspacioMolecular3D" ""
    ${If} $R3 = 0
      ${ExitDo}
    ${EndIf}
    ${If} ${Cmd} `MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(em3dAbierta)" /SD IDCANCEL IDCANCEL`
      Pop $R3
      Abort
    ${EndIf}
  ${Loop}
  Pop $R3
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro EM3D_ESPERAR_CIERRE
!macroend

; ---------- antes de copiar archivos: se quita la versión anterior (Electron), conservando lo guardado ----------
!macro NSIS_HOOK_PREINSTALL
  !insertmacro EM3D_ESPERAR_CIERRE
  Push $R0
  Push $R1
  Push $R2
  ReadRegStr $R1 HKCU "${EM3D_CLAVE_ANTERIOR}" "UninstallString"
  StrCmp $R1 "" em3d_listo
  DetailPrint "$(em3dQuitandoAnterior)"
  ReadRegStr $R0 HKCU "${EM3D_CLAVE_ANTERIOR}" "InstallLocation"
  StrCmp $R0 "" 0 +2
    StrCpy $R0 "$LOCALAPPDATA\Programs\Espacio Molecular 3D"
  ; la versión anterior no puede estar abierta (su ventana es de Electron: clase Chrome_WidgetWin_1)
  em3d_espera:
    FindWindow $R2 "Chrome_WidgetWin_1" "Espacio Molecular 3D"
    StrCmp $R2 0 em3d_quitar
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(em3dAnteriorAbierta)" /SD IDCANCEL IDRETRY em3d_espera
    Goto em3d_fallo
  em3d_quitar:
    IfFileExists "$R0\${EM3D_DESINSTALADOR_ANTERIOR}" 0 em3d_fallo
    ; /S = en silencio; /KEEP_APP_DATA = conservar lo guardado (ya lo hace por defecto: es una seguridad extra);
    ; _?= hace que ExecWait espere a que termine
    ExecWait '"$R0\${EM3D_DESINSTALADOR_ANTERIOR}" /S /KEEP_APP_DATA _?=$R0' $R2
    Delete "$R0\${EM3D_DESINSTALADOR_ANTERIOR}"
    RMDir "$R0"
    ; se comprueba que de verdad se quitó
    ReadRegStr $R1 HKCU "${EM3D_CLAVE_ANTERIOR}" "UninstallString"
    StrCmp $R1 "" em3d_listo
  em3d_fallo:
    MessageBox MB_OK|MB_ICONSTOP "$(em3dNoSePudoQuitar)" /SD IDOK
    Pop $R2
    Pop $R1
    Pop $R0
    Abort
  em3d_listo:
  Pop $R2
  Pop $R1
  Pop $R0
!macroend

; ---------- después de copiar: acceso directo en el escritorio siempre, como el instalador anterior ----------
; (Tauri lo crea solo en modo silencioso; con ventanas lo deja como casilla en la página final)
!macro NSIS_HOOK_POSTINSTALL
  ${If} $PassiveMode <> 1
  ${AndIfNot} ${Silent}
    Call CreateOrUpdateDesktopShortcut
  ${EndIf}
!macroend

; ---------- página final: los mismos textos que el instalador anterior (sin la casilla del acceso directo) ----------
!macro NSIS_HOOK_PREFINISHPAGE
  !undef MUI_FINISHPAGE_SHOWREADME
  !undef MUI_FINISHPAGE_SHOWREADME_TEXT
  !undef MUI_FINISHPAGE_SHOWREADME_FUNCTION
  ; título en 3 líneas: en 2 líneas "Completando el Asistente de Instalación de Espacio Molecular 3D" quedaba cortado
  ; en "3D" (es el título que trae NSIS en español; solo se le da más alto)
  !define MUI_FINISHPAGE_TITLE_3LINES
  !define MUI_FINISHPAGE_TEXT "$(em3dFinal)"
  !define MUI_FINISHPAGE_RUN_TEXT "$(em3dAbrirAhora)"
  ; dato "Empresa" en las propiedades del instalador, como el anterior (aquí ya existe ${MANUFACTURER})
  VIAddVersionKey "CompanyName" "${MANUFACTURER}"
!macroend
