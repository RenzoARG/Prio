const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');
const { exec, execFile } = require('child_process');
const Store = require('electron-store');
const AutoLaunch = require('auto-launch');

const store = new Store();

const autoLauncher = new AutoLaunch({
  name: 'Prio',
  path: app.getPath('exe'),
  isHidden: true, // arranca oculto en el tray
});

// Unica instancia: si ya hay una abierta, mostrarla en vez de abrir otra
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

// --- Configuración ---
const MONITOR_INTERVAL_MS = 5000; // revisar cada 5 segundos

const PRIORITY_CLASSES = [
  { label: 'Idle', value: 'Idle' },
  { label: 'Below Normal', value: 'BelowNormal' },
  { label: 'Normal', value: 'Normal' },
  { label: 'Above Normal', value: 'AboveNormal' },
  { label: 'High', value: 'High' },
  { label: 'Realtime', value: 'Realtime' },
];

let mainWindow = null;
let tray = null;
let monitorInterval = null;
let isMonitoring = true; // siempre activo por defecto
let appIsQuitting = false;

// --- Utilidades de PowerShell ---

function runPowerShell(command) {
  return new Promise((resolve, reject) => {
    // Usamos execFile con arreglo de argumentos para evitar problemas de comillas
    execFile('powershell', ['-NoProfile', '-Command', command], {
      windowsHide: true,
      timeout: 15000,
    }, (error, stdout, stderr) => {
      if (error) {
        // Log el error pero no rechazar completamente - permite que la app siga funcionando
        console.error('Error en PowerShell:', error.message, stderr?.substring(0, 200));
        // Si el error es porque el comando falló, intentarparse JSON vacío
        if (stderr && stderr.includes('Command failed')) {
          resolve('{}');
        } else {
          reject(error);
        }
      } else {
        // Limpiar el output y asegurar que sea JSON válido
        const result = stdout.trim();
        try {
          JSON.parse(result); // Validar que sea JSON
        } catch {
          // Si no es JSON válido, devolver vacío
          resolve('{}');
        }
        resolve(result);
      }
    });
  });
}

/**
 * Ejecuta un único bloque de PowerShell que aplica TODAS las reglas de una vez
 * y devuelve un JSON con el estado actual de cada proceso.
 * Aplica la prioridad a TODOS los procesos que coincidan con el nombre (ej. todos los chrome.exe).
 */
function buildMonitorScript(rules) {
  const entries = Object.entries(rules);
  if (entries.length === 0) return '@{} | ConvertTo-Json';

  // Limpiar nombres de procesos: remover caracteres que puedan romper el quoting del PowerShell
  const safeEntries = entries.map(([name, prio]) => {
    // Escape single quotes and special characters for PowerShell
    const safeName = name.replace(/'/g, "''"); // Escape single quotes in PowerShell
    const safePrio = prio.replace(/'/g, "''");
    return `'${safeName}' = '${safePrio}'`;
  }).join('; ');

  const script = `
$rules = @{ ${safeEntries} }
$result = @{}
foreach ($name in $rules.Keys) {
  try {
    $procs = Get-Process -Name $name -ErrorAction SilentlyContinue
    if ($procs) {
      $applied = 0
      $failed = 0
      $current = 'Desconocido'
      foreach ($proc in $procs) {
        try {
          $proc.PriorityClass = $rules[$name]
          $proc.Refresh()
          $current = $proc.PriorityClass.ToString()
          $applied++
        } catch {
          $failed++
        }
      }
      $result[$name] = @{
        current = $current
        target = $rules[$name]
        running = $true
        applied = $applied
        failed = $failed
        count = $procs.Count
      }
    } else {
      $result[$name] = @{
        current = $null
        target = $rules[$name]
        running = $false
        applied = 0
        failed = 0
        count = 0
      }
    }
  } catch {
    // Si falla completamente este par de regla, registrar y continuar
    $result[$name] = @{
      current = 'Error'
      target = $rules[$name]
      running = false
      applied = 0
      failed = 1
      count = 0
    }
  }
}
$result | ConvertTo-Json -Depth 3
`;
  return script;
}

function checkAdmin() {
  return new Promise((resolve) => {
    // WindowsPrincipal es mas confiable que "net session" (no depende del servicio Server)
    execFile('powershell', [
      '-NoProfile',
      '-Command',
      '$p = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent()); $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)',
    ], { windowsHide: true, timeout: 8000 }, (error, stdout) => {
      resolve(stdout.trim() === 'True');
    });
  });
}

function getProcessList() {
  // try/catch por proceso: Vanguard tiene procesos protegidos que tiran
  // "Access is denied" al leer PriorityClass y rompian todo el pipeline.
  const script = `
$out = @()
foreach ($p in (Get-Process -ErrorAction SilentlyContinue)) {
  try { $pc = $p.PriorityClass.ToString() } catch { $pc = 'Protegido' }
  $out += [PSCustomObject]@{ ProcessName = $p.ProcessName; PriorityClass = $pc }
}
$seen = @{}
$final = @()
foreach ($o in ($out | Sort-Object ProcessName)) {
  if (-not $seen.ContainsKey($o.ProcessName)) {
    $seen[$o.ProcessName] = $true
    $final += $o
  }
}
$final | ConvertTo-Json
`;
  return runPowerShell(script);
}

// --- Ventana principal ---

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 860,
    height: 640,
    minWidth: 700,
    minHeight: 480,
    show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Minimizar al tray en lugar de cerrar la ventana
  mainWindow.on('minimize', (event) => {
    event.preventDefault();
    mainWindow.hide();
  });

  // Cerrar la ventana al tray en lugar de salir de la app
  mainWindow.on('close', (event) => {
    if (!appIsQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // Si arranca por auto-launch (--hidden), no mostrar la ventana: solo tray
  const startHidden = process.argv.includes('--hidden');
  if (!startHidden) {
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// --- Tray ---

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'));
  tray = new Tray(icon);

  function updateTrayMenu() {
    const template = [
      {
        label: 'Abrir Prio',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          } else {
            createWindow();
          }
        },
      },
      { type: 'separator' },
      {
        label: 'Revisar procesos ahora',
        click: () => {
          tickMonitoring().catch(() => {});
        },
      },
      { type: 'separator' },
      {
        label: 'Salir',
        click: () => {
          appIsQuitting = true;
          if (monitorInterval) clearInterval(monitorInterval);
          app.quit();
        },
      },
    ];
    const menu = Menu.buildFromTemplate(template);
    tray.setContextMenu(menu);
    tray.setToolTip('Prio - Monitoreo ACTIVO');
  }

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });

  updateTrayMenu();
  return updateTrayMenu;
}

// --- Monitoreo ---

function notifyRenderers(data) {
  BrowserWindow.getAllWindows().forEach((win) => {
    if (!win.isDestroyed() && win.webContents) {
      win.webContents.send('monitor-update', data);
    }
  });
}

async function tickMonitoring() {
  const rules = store.get('rules', {});
  const script = buildMonitorScript(rules);
  try {
    const stdout = await runPowerShell(script);
    const result = stdout ? JSON.parse(stdout) : {};
    notifyRenderers({ rules, states: result });
    return result;
  } catch (err) {
    console.error('Error en monitoreo:', err.message);
    notifyRenderers({ rules, states: {}, error: err.message });
    return {};
  }
}

function startMonitoring() {
  if (monitorInterval) return;
  isMonitoring = true;
  monitorInterval = setInterval(tickMonitoring, MONITOR_INTERVAL_MS);
  // Tick inmediato
  tickMonitoring().catch(() => {});
  updateTrayMenuFn();
}

// El monitoreo no se puede desactivar: tener la app abierta implica que debe funcionar.
function stopMonitoring() {
  // no-op: siempre activo
}

function toggleMonitoring() {
  // no-op: siempre activo
}

let updateTrayMenuFn = () => {};

// --- IPC ---

ipcMain.handle('get-priority-classes', () => PRIORITY_CLASSES);

ipcMain.handle('get-rules', () => store.get('rules', {}));

ipcMain.handle('get-monitoring', () => true);

ipcMain.handle('check-admin', async () => checkAdmin());

ipcMain.handle('get-process-list', async () => {
  try {
    const stdout = await getProcessList();
    return stdout ? JSON.parse(stdout) : [];
  } catch (err) {
    return [];
  }
});

ipcMain.handle('add-rule', (event, { processName, priority }) => {
  const rules = store.get('rules', {});
  rules[processName] = priority;
  store.set('rules', rules);
  // Si el monitoreo está activo, aplicar de inmediato
  if (isMonitoring) tickMonitoring().catch(() => {});
  return { ok: true, rules };
});

ipcMain.handle('remove-rule', (event, processName) => {
  const rules = store.get('rules', {});
  delete rules[processName];
  store.set('rules', rules);
  return { ok: true, rules };
});

ipcMain.handle('update-rule', (event, { processName, priority }) => {
  const rules = store.get('rules', {});
  rules[processName] = priority;
  store.set('rules', rules);
  if (isMonitoring) tickMonitoring().catch(() => {});
  return { ok: true, rules };
});

ipcMain.handle('set-monitoring', () => {
  startMonitoring();
  return { ok: true, monitoring: true };
});

ipcMain.handle('tick-now', async () => tickMonitoring());

ipcMain.handle('get-auto-launch', async () => {
  return await autoLauncher.isEnabled();
});

ipcMain.handle('set-auto-launch', async (event, enabled) => {
  if (enabled) await autoLauncher.enable();
  else await autoLauncher.disable();
  return { ok: true, enabled };
});

// --- Ciclo de vida ---

app.whenReady().then(() => {
  updateTrayMenuFn = createTray(); // crear tray UNA sola vez y guardar la función de actualizar menú
  createWindow();

  // Iniciar monitoreo si estaba activado en la sesión anterior
  if (isMonitoring) startMonitoring();
});

app.on('window-all-closed', () => {
  // No salir: la app vive en el tray
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Si se intenta abrir una segunda instancia, mostrar la ventana ya existente
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    createWindow();
  }
});

app.on('before-quit', () => {
  appIsQuitting = true;
  if (monitorInterval) clearInterval(monitorInterval);
});
