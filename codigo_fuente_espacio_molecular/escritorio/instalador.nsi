; Instalador de Espacio Molecular 3D para Windows
; © 2026 Sebastián Ramírez · Todos los derechos reservados.
; Se instala solo para el usuario (no pide permisos de administrador) y se desinstala desde
; Configuración → Aplicaciones o desde el acceso "Desinstalar" de su carpeta.
Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define NOMBRE "Espacio Molecular 3D"
!ifndef VERSION
  !define VERSION "1.0.0"
!endif
!define AUTOR "Sebastián Ramírez"
!define EXE "Espacio Molecular 3D.exe"
!define DESINST "Desinstalar Espacio Molecular 3D.exe"
!define CLAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\EspacioMolecular3D"

Name "${NOMBRE}"
OutFile "salida/Instalar Espacio Molecular 3D ${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Espacio Molecular 3D"
InstallDirRegKey HKCU "Software\EspacioMolecular3D" "Carpeta"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "© 2026 ${AUTOR}"
ShowInstDetails nevershow
ShowUninstDetails nevershow

!define MUI_ICON "recursos/icono.ico"
!define MUI_UNICON "recursos/icono.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Instalar ${NOMBRE}"
!define MUI_WELCOMEPAGE_TEXT "Este asistente instalará ${NOMBRE} ${VERSION} en este computador.$\r$\n$\r$\nEs una aplicación propia: no necesita navegador, usa directamente la tarjeta de video y funciona sin internet. Cuando hay conexión, descarga sola las versiones nuevas.$\r$\n$\r$\n© 2026 ${AUTOR}. Todos los derechos reservados."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir ${NOMBRE} ahora"
!define MUI_FINISHPAGE_TEXT "${NOMBRE} quedó instalado. Tiene un acceso directo en el escritorio y en el menú Inicio.$\r$\n$\r$\nPara desinstalarlo: Configuración → Aplicaciones → ${NOMBRE}."

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=${LANG_SPANISH} "ProductName" "${NOMBRE}"
VIAddVersionKey /LANG=${LANG_SPANISH} "CompanyName" "${AUTOR}"
VIAddVersionKey /LANG=${LANG_SPANISH} "LegalCopyright" "© 2026 ${AUTOR}. Todos los derechos reservados."
VIAddVersionKey /LANG=${LANG_SPANISH} "FileDescription" "Instalador de ${NOMBRE}"
VIAddVersionKey /LANG=${LANG_SPANISH} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_SPANISH} "ProductVersion" "${VERSION}"

; si la aplicación está abierta, hay que cerrarla antes de instalar o desinstalar
!macro EsperarCierre
  esperar:
    FindWindow $0 "Chrome_WidgetWin_1" "${NOMBRE}"
    StrCmp $0 0 listo
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "${NOMBRE} está abierto. Ciérrelo y apriete Reintentar." IDRETRY esperar
    Abort
  listo:
!macroend

Function .onInit
  !insertmacro EsperarCierre
FunctionEnd

Section "Instalar"
  SetOutPath "$INSTDIR"
  ; se reemplaza la versión anterior completa (no se tocan los datos guardados del usuario)
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  File /r "salida/win-unpacked/*"
  WriteUninstaller "$INSTDIR\${DESINST}"
  CreateShortCut "$DESKTOP\${NOMBRE}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortCut "$SMPROGRAMS\${NOMBRE}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  WriteRegStr HKCU "Software\EspacioMolecular3D" "Carpeta" "$INSTDIR"
  WriteRegStr HKCU "${CLAVE}" "DisplayName" "${NOMBRE}"
  WriteRegStr HKCU "${CLAVE}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLAVE}" "Publisher" "${AUTOR}"
  WriteRegStr HKCU "${CLAVE}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${CLAVE}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLAVE}" "UninstallString" '"$INSTDIR\${DESINST}"'
  WriteRegStr HKCU "${CLAVE}" "QuietUninstallString" '"$INSTDIR\${DESINST}" /S'
  WriteRegDWORD HKCU "${CLAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CLAVE}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${CLAVE}" "EstimatedSize" "$0"
SectionEnd

Function un.onInit
  !insertmacro EsperarCierre
FunctionEnd

Section "Uninstall"
  Delete "$DESKTOP\${NOMBRE}.lnk"
  Delete "$SMPROGRAMS\${NOMBRE}.lnk"
  ; se borran solo los archivos de la aplicación, nunca otros archivos de la carpeta
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\${DESINST}"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${CLAVE}"
  DeleteRegKey HKCU "Software\EspacioMolecular3D"
  IfSilent fin
  MessageBox MB_YESNO|MB_ICONQUESTION "¿Borrar también lo guardado en este computador (construcciones del laboratorio, ajustes y progreso de los desafíos)?" IDNO fin
  RMDir /r "$APPDATA\${NOMBRE}"
  fin:
SectionEnd
