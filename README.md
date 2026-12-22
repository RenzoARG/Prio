# Prio

**¿League te anda como el tuje? Sorpresa: ¡es Vanguard!**

Resulta que Riot prioriza su anticheat (Vanguard) antes que la calidad de juego. Entonces tu PC le da prioridad alta al "spyware" y al juego le queda lo que sobra.

**Prio** es una app minimalista de Windows que vive en la bandeja del sistema (tray) y cambia la prioridad de procesos automáticamente a un valor que tú configures.

## Qué hace

- Monitorea los procesos que le digas cada 5 segundos.
- Les aplica la prioridad objetivo automáticamente (ej. baja Vanguard a **Normal**, sube League of Legends a **High** o **Normal** cuando se pone en Baja).
- Vive en el tray: al darle "X" o minimizar, no se cierra, se queda ahí esperando.
- Bajo consumo: hace una sola consulta por ciclo, no escanea todo el sistema constantemente.

## Viene preconfigurado para

La app trae lista para tocar los ejecutables pertinentes de Riot:

| Proceso | Prioridad objetivo | Por qué |
|---------|-------------------|---------|
| `vanguard` | Normal | Bajarle el priority al anticheat que se cree dueño de tu PC |
| `LeagueClient` | High | Que el cliente de League no vaya a paso de tortuga |
| `League of Legends` (o `LeagueClient`) | High / Normal | Evitar que lo pongan en "Baja" |

Los nombres van **sin `.exe`**, tal como aparecen en el Administrador de tareas. Podés agregar, editar o eliminar procesos desde la lista estilo Task Manager de la app.

## Requisitos

- Windows 10 / 11
- **Ejecutar como administrador** (obligatorio: cambiar prioridad de procesos ajenos requiere permisos elevados)
- Node.js instalado (solo para correr desde el código)

## Cómo usarlo

1. Descargá/cloná este repositorio.
2. Abrí una terminal (PowerShell o CMD) **como administrador** dentro de la carpeta.
3. Instalá dependencias:

   ```powershell
   npm install
   ```

4. Iniciá la app:

   ```powershell
   npm start
   ```

5. La primera vez se descarga Electron (tarda un minuto). Después se abre la ventana de Prio.
6. Agregá los procesos que quieras controlar, elegí la prioridad y activá el monitoreo.
7. Minimizá o cerrá la ventana: Prio sigue corriendo en el tray haciendo su trabajo.

## Advertencia

Esta app requiere derechos de administrador para funcionar. Si no se ejecuta como admin, no podrá cambiar la prioridad de procesos como Vanguard.

---

Hecho con Electron + Node.js. Código abierto, úsalo bajo tu propio riesgo.