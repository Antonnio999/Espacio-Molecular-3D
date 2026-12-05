/* Espacio Molecular 3D — lanzador
   Abre recursos\index.html (al lado de este .exe) en Microsoft Edge o Google Chrome
   como ventana de aplicación y en pantalla completa. Si ya está abierta, la trae al frente.
   Funciona desde cualquier carpeta o pendrive: no instala nada ni escribe en el registro. */
#ifndef UNICODE
#define UNICODE
#endif
#define _UNICODE
#include <windows.h>
#include <shellapi.h>
#include <wchar.h>

static const wchar_t *TITULO = L"Espacio Molecular 3D";

/* busca la ventana de la app ya abierta (Edge y Chrome usan la clase Chrome_WidgetWin_1) */
static BOOL CALLBACK buscar(HWND h, LPARAM lp) {
  wchar_t cls[64], t[512];
  if (!IsWindowVisible(h)) return TRUE;
  if (!GetClassNameW(h, cls, 64) || wcscmp(cls, L"Chrome_WidgetWin_1") != 0) return TRUE;
  int n = GetWindowTextW(h, t, 512);
  if (n <= 0) return TRUE;
  if (wcsncmp(t, TITULO, wcslen(TITULO)) == 0) { *(HWND *)lp = h; return FALSE; }
  return TRUE;
}
static HWND ventanaApp(void) { HWND h = NULL; EnumWindows(buscar, (LPARAM)&h); return h; }

/* ¿la ventana cubre todo el monitor? */
static int enPantallaCompleta(HWND h) {
  RECT r; if (!GetWindowRect(h, &r)) return 0;
  MONITORINFO mi; mi.cbSize = sizeof mi;
  if (!GetMonitorInfoW(MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST), &mi)) return 0;
  return r.left <= mi.rcMonitor.left && r.top <= mi.rcMonitor.top && r.right >= mi.rcMonitor.right && r.bottom >= mi.rcMonitor.bottom;
}

/* la deja al frente y, si no está en pantalla completa, aprieta F11 */
static void pantallaCompleta(HWND h) {
  if (IsIconic(h)) ShowWindow(h, SW_RESTORE);
  SetForegroundWindow(h);
  for (int intento = 0; intento < 3 && !enPantallaCompleta(h); intento++) {
    Sleep(intento ? 700 : 350);
    if (GetForegroundWindow() != h) { SetForegroundWindow(h); Sleep(120); }
    if (GetForegroundWindow() != h || enPantallaCompleta(h)) continue;
    INPUT in[2]; ZeroMemory(in, sizeof in);
    in[0].type = INPUT_KEYBOARD; in[0].ki.wVk = VK_F11;
    in[1].type = INPUT_KEYBOARD; in[1].ki.wVk = VK_F11; in[1].ki.dwFlags = KEYEVENTF_KEYUP;
    SendInput(2, in, sizeof(INPUT));
    for (int k = 0; k < 15 && !enPantallaCompleta(h); k++) Sleep(100);
  }
}

static int existe(const wchar_t *p) { DWORD a = GetFileAttributesW(p); return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY); }

/* lee la ruta del navegador desde "App Paths" del registro */
static int desdeRegistro(HKEY raiz, const wchar_t *exe, wchar_t *out, DWORD cap) {
  wchar_t clave[256];
  swprintf(clave, 256, L"SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\%ls", exe);
  HKEY k; if (RegOpenKeyExW(raiz, clave, 0, KEY_READ, &k) != ERROR_SUCCESS) return 0;
  DWORD tipo = 0, tam = cap * sizeof(wchar_t);
  LONG r = RegQueryValueExW(k, NULL, NULL, &tipo, (LPBYTE)out, &tam);
  RegCloseKey(k);
  if (r != ERROR_SUCCESS || (tipo != REG_SZ && tipo != REG_EXPAND_SZ)) return 0;
  out[cap - 1] = 0;
  if (out[0] == L'"') { size_t L = wcslen(out); memmove(out, out + 1, L * sizeof(wchar_t)); wchar_t *q = wcschr(out, L'"'); if (q) *q = 0; }
  if (tipo == REG_EXPAND_SZ) { wchar_t tmp[MAX_PATH * 2]; if (ExpandEnvironmentStringsW(out, tmp, MAX_PATH * 2)) { wcsncpy(out, tmp, cap - 1); out[cap - 1] = 0; } }
  return existe(out);
}

static int buscarNavegador(wchar_t *out, DWORD cap) {
  const wchar_t *exes[] = { L"msedge.exe", L"chrome.exe" };
  const wchar_t *fijas[] = {
    L"%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe",
    L"%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe",
    L"%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe",
    L"%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe",
    L"%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe",
    L"%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" };
  for (int i = 0; i < 2; i++) {
    if (desdeRegistro(HKEY_LOCAL_MACHINE, exes[i], out, cap)) return 1;
    if (desdeRegistro(HKEY_CURRENT_USER, exes[i], out, cap)) return 1;
    for (int j = 0; j < 6; j++) {
      if ((i == 0) != (wcsstr(fijas[j], L"msedge") != NULL)) continue;
      if (ExpandEnvironmentStringsW(fijas[j], out, cap) && existe(out)) return 1;
    }
  }
  return 0;
}

/* ruta de Windows -> dirección file:/// (UTF-8 con %XX donde haga falta) */
static void aUrl(const wchar_t *ruta, wchar_t *url, size_t cap) {
  char u8[MAX_PATH * 8]; int n = WideCharToMultiByte(CP_UTF8, 0, ruta, -1, u8, sizeof u8, NULL, NULL);
  size_t o = 0; const char *hex = "0123456789ABCDEF";
  const char *p = u8;
  if (p[0] == '\\' && p[1] == '\\') { wcscpy(url, L"file:"); o = 5; }
  else { wcscpy(url, L"file:///"); o = 8; }
  for (int i = 0; i < n - 1 && o + 4 < cap; i++) {
    unsigned char c = (unsigned char)p[i];
    if (c == '\\') url[o++] = L'/';
    else if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-' || c == '.' || c == '_' || c == '~' || c == '/' || c == ':') url[o++] = (wchar_t)c;
    else { url[o++] = L'%'; url[o++] = (wchar_t)hex[c >> 4]; url[o++] = (wchar_t)hex[c & 15]; }
  }
  url[o] = 0;
}

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE prev, PWSTR cmd, int show) {
  (void)inst; (void)prev; (void)cmd; (void)show;
  /* una sola ventana: si ya está abierta, se trae al frente */
  HWND ya = ventanaApp();
  if (ya) { pantallaCompleta(ya); return 0; }

  wchar_t dir[MAX_PATH * 2]; DWORD n = GetModuleFileNameW(NULL, dir, MAX_PATH * 2);
  if (!n || n >= MAX_PATH * 2) return 1;
  wchar_t *barra = wcsrchr(dir, L'\\'); if (barra) *barra = 0;
  wchar_t html[MAX_PATH * 2]; swprintf(html, MAX_PATH * 2, L"%ls\\recursos\\index.html", dir);
  if (!existe(html)) {
    MessageBoxW(NULL, L"No encuentro la carpeta \"recursos\" al lado de Espacio Molecular 3D.exe.\n\n"
      L"Copia la carpeta \"Espacio Molecular 3D\" completa (el .exe y la carpeta recursos juntos) y ábrela de nuevo.",
      TITULO, MB_OK | MB_ICONWARNING);
    return 1;
  }
  wchar_t url[MAX_PATH * 10]; aUrl(html, url, MAX_PATH * 10 - 8);
  wcscat(url, L"?exe=1");
  wchar_t nav[MAX_PATH * 2];
  if (buscarNavegador(nav, MAX_PATH * 2)) {
    wchar_t linea[MAX_PATH * 14];
    swprintf(linea, MAX_PATH * 14, L"\"%ls\" --app=\"%ls\" --start-maximized --start-fullscreen", nav, url);
    STARTUPINFOW si; PROCESS_INFORMATION pi; ZeroMemory(&si, sizeof si); si.cb = sizeof si; ZeroMemory(&pi, sizeof pi);
    if (CreateProcessW(nav, linea, NULL, NULL, FALSE, 0, NULL, dir, &si, &pi)) {
      CloseHandle(pi.hThread); CloseHandle(pi.hProcess);
      AllowSetForegroundWindow(ASFW_ANY);
      /* espera a que aparezca la ventana (hasta 20 s) y la deja en pantalla completa */
      for (int i = 0; i < 200; i++) {
        HWND h = ventanaApp();
        if (h) { pantallaCompleta(h); break; }
        Sleep(100);
      }
      return 0;
    }
  }
  /* sin Edge ni Chrome: se abre en el navegador que haya */
  if ((INT_PTR)ShellExecuteW(NULL, L"open", html, NULL, dir, SW_SHOWMAXIMIZED) > 32) {
    MessageBoxW(NULL, L"No encontré Microsoft Edge ni Google Chrome, así que la abrí en tu navegador.\n\n"
      L"Para que el 3D funcione mejor, instala Edge o Chrome.", TITULO, MB_OK | MB_ICONINFORMATION);
    return 0;
  }
  MessageBoxW(NULL, L"No pude abrir la aplicación. Abre recursos\\index.html con Microsoft Edge o Google Chrome.", TITULO, MB_OK | MB_ICONERROR);
  return 1;
}
