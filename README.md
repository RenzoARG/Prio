# Prio

**🆕 Versión 1.0.3 - Bug fixes críticos**

Se solucionaron dos errores importantes:
- **Timeout de permisos administrativos**: El check de ahora usa 8s en lugar de 5s, evitando falsos negativos
- **Estabilidad en el cambio de prioridades**: La interfaz ya no se tilda al asignar prioridades, y PowerShell maneja gracefully cuándo un proceso no está corriendo

**¿League te anda como el tuje? Sorpresa: ¡es Vanguard!**

Resulta que Riot prioriza su anticheat antes que la calidad de juego. Entonces tu PC le da prioridad alta al `vgc` y al juego le queda lo que sobra. Prio existe para acomodar eso y que juegues sin picos de lag.

**Prio** es una app minimalista de Windows que vive en la bandeja del sistema (tray) y les fija la prioridad que vos elijas a los procesos, automáticamente, cada 5 segundos.

## Que hace

- Muestra una lista estilo Task Manager con todos los procesos activos y su prioridad actual.
- Click derecho sobre un proceso → **Asignar prioridad** → pasa a la lista de **Reglas activas**.
- Les aplica la prioridad objetivo automáticamente cada 5 segundos (aunque lo cambies desde el Administrador de tareas, Prio lo revierte).
- Si existen varios procesos con el mismo nombre (ej. múltiples `chrome.exe`), la prioridad se aplica a **todos** ellos, no solo al primero.
- Vive en el tray: al darle "X" o minimizar, no se cierra, se queda ahí esperando.
- Opción **Arrancar con Windows**: cuando activás el checkbox, Prio inicia oculto (solo en el tray, sin ventana).
- Instancia única: si ya está abierto, se enfoca la ventana existente en vez de abrir otro.
- Bajo consumo: una sola consulta por ciclo, no escanea todo el sistema constantemente.

## Como acomodar Vanguard (lo que viniste a hacer, anti-picos-de-lag)

Cuando tengas el League abierto, buscá estos dos procesos en la lista y hacé click derecho sobre cada uno:

| Proceso en la lista | Prioridad a elegir | Por qué |
|---------------------|--------------------|---------|
| `vgc` | **Normal** | El servicio de Vanguard. Bajarle el priority al anticheat que se cree dueño de tu PC |
| `League of Legends` | **Normal** | El proceso del juego (aparece con ese nombre, con espacio). Evita los picos de lag cuando lo ponen en Baja |

Los nombres van **sin `.exe`**, tal como aparecen en la lista de Prio / Administrador de tareas.

Pasos:
 1. Descargá el exe de **Releases** (ver abajo) y ejecutalo **como administrador**.
 2. Abrí Prio con el League corriendo.
 3. En "Procesos activos" buscá `vgc` → click derecho → **Normal**.
 4. Buscá `League of Legends` → click derecho → **Normal**.
 5. Listo: aparecen en "Reglas activas" en estado **OK** y Prio se encarga de mantenerlos así, aunque el Administrador de tareas intente cambiarlos.

Si jugás Valorant, con `vgc` en Normal ya alcanza.

## Descarga e instalacion

Andá a la pestaña **[Releases](../../releases)** y descargá una de estas opciones:

- **Prio Setup x64.exe** — instalador (NSIS). Te crea acceso directo en el escritorio.
- **Prio x64.exe** — versión portable, se corre directamente sin instalar.

**Importante:** ejecutalo siempre **como administrador** (clic derecho → Ejecutar como administrador). Si no, Prio no podrá cambiar la prioridad de procesos como `vgc`. El header muestra "Administrador: SI" en verde cuando está todo bien.

Tildá **Arrancar con Windows** si querés que se inicie solo, oculto en el tray.

## Requisitos

- Windows 10 / 11 (x64)
- Permisos de administrador

## Advertencia

Esta app requiere derechos de administrador para funcionar. Usala bajo tu propio riesgo.

---

Hecho con Electron + Node.js. Codigo abierto.
