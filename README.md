# Prio

**¿League te anda como el tuje? Sorpresa: ¡es Vanguard!**

Resulta que Riot prioriza su anticheat antes que la calidad de juego. Entonces tu PC le da prioridad alta al `vgc` y al juego le queda lo que sobra. Prio existe para acomodar eso.

**Prio** es una app minimalista de Windows que vive en la bandeja del sistema (tray) y les fija la prioridad que vos elijas a los procesos, automáticamente, cada 5 segundos.

##¿Qué hace

- Muestra una lista estilo Task Manager con todos los procesos activos y su prioridad actual.
- Click derecho sobre un proceso → **Asignar prioridad** → pasa a la lista de **Reglas activas**.
- Les aplica la prioridad objetivo automáticamente cada 5 segundos (aunque lo cambies desde el Administrador de tareas, Prio lo revierte).
- Vive en el tray: al darle "X" o minimizar, no se cierra, se queda ahí esperando.
- Opción **Arrancar con Windows**: cuando activás el checkbox, Prio inicia oculto (solo en el tray, sin ventana).
- Instancia única: si ya está abierto, se enfoca la ventana existente en vez de abrir otro.
- Bajo consumo: una sola consulta por ciclo, no escanea todo el sistema constantemente.

## Como acomodar Vanguard (lo que viniste a hacer)

Cuando tengas el League abierto, buscá estos dos procesos en la lista y hacé click derecho sobre cada uno:

| Proceso en la lista | Prioridad a elegir | Por qué |
|---------------------|--------------------|---------|
| `vgc` | **Normal** | El servicio de Vanguard. Bajarle el priority al anticheat que se cree dueño de tu PC |
| `League of Legends` | **Normal** | El proceso del juego (aparece con ese nombre, con espacio). Evita que quede en Baja |

Los nombres van **sin `.exe`**, tal como aparecen en la lista de Prio / Administrador de tareas.

 Pasos:
 1. Abrí Prio (como administrador) con el League corriendo.
 2. En "Procesos activos" buscá `vgc` → click derecho → **Normal**.
 3. Buscá `League of Legends` → click derecho → **Normal**.
 4. Listo: aparecen en "Reglas activas" en estado **OK** y Prio se encarga de mantenerlos así.

Si jugás Valorant, lo mismo con `vgc` ya alcanza.

## Requisitos

- Windows 10 / 11
- **Ejecutar como administrador** (obligatorio: cambiar prioridad de procesos ajenos requiere permisos elevados). El header muestra "Administrador: SI" en verde cuando está todo bien.

## Cómo usarlo (desde el código)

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

5. Tildá **Arrancar con Windows** si querés que se inicie solo (oculto en el tray).
6. Minimizá o cerrá la ventana: Prio sigue corriendo en el tray haciendo su trabajo.

## Instalador .exe

Los releases de GitHub traen un instalador (NSIS) y una versión portable. También podés compilarlo vos:

```powershell
npm run dist
```

El resultado queda en `dist/`. (En Windows sin "Modo desarrollador" el build local puede quejarse por symlinks; en GitHub Actions funciona sin problema.)

Para generar un release automático, pusheá un tag:

```powershell
git tag v1.0.0
git push origin v1.0.0
```

El workflow `.github/workflows/release.yml` compila y sube los `.exe` a la pestaña Releases.

## Advertencia

Esta app requiere derechos de administrador para funcionar. Si no se ejecuta como admin, no podrá cambiar la prioridad de procesos como `vgc`.

---

Hecho con Electron + Node.js. Código abierto, úsalo bajo tu propio riesgo.
