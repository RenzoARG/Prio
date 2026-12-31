const API = window.prioAPI;

const processBody = document.getElementById('processBody');
const rulesBody = document.getElementById('rulesBody');
const contextMenu = document.getElementById('contextMenu');
const contextTitle = document.getElementById('contextTitle');
const adminChip = document.getElementById('adminChip');
const autoLaunchCheckbox = document.getElementById('autoLaunchCheckbox');

let allProcesses = [];
let rules = {};
let states = {};
let selectedProcess = null;

async function init() {
  // Verificar permisos con timeout de seguridad (nunca se queda colgado)
  const isAdmin = await Promise.race([
    API.checkAdmin(),
    new Promise((resolve) => setTimeout(() => resolve('timeout'), 8000)),
  ]);
  if (isAdmin === 'timeout') {
    adminChip.textContent = 'Administrador: No se pudo verificar';
    adminChip.style.background = '#fff3e0';
    adminChip.style.color = '#e69500';
  } else if (isAdmin) {
    adminChip.textContent = 'Administrador: SI';
    adminChip.style.background = '#e8f5e9';
    adminChip.style.color = '#2e7d32';
  } else {
    adminChip.textContent = 'Administrador: NO (ejecuta como admin)';
    adminChip.style.background = '#ffebee';
    adminChip.style.color = '#c94f4f';
  }

  // Estado del arranque automatico
  try {
    autoLaunchCheckbox.checked = await API.getAutoLaunch();
  } catch (e) {
    console.error('Error consultando arranque automatico:', e);
  }
  autoLaunchCheckbox.addEventListener('change', async () => {
    try {
      await API.setAutoLaunch(autoLaunchCheckbox.checked);
    } catch (e) {
      autoLaunchCheckbox.checked = !autoLaunchCheckbox.checked;
      console.error('Error cambiando arranque automatico:', e);
    }
  });

  await loadProcesses();
  await loadRules();

  // Tick inicial para poblar estados de las reglas
  try {
    const initialStates = await API.tickNow();
    states = initialStates || {};
    // Asegurar que rules también tenga un valor inicial
    rules = initialStates?.rules || {};
    renderRules();
  } catch (e) {
    console.error('Error en tick inicial:', e);
    // Si falla el tick inicial, las reglas se poblarán con las cargadas desde storage
  }

  // Refresco automatico de la lista de procesos (cada 3s)
  setInterval(async () => {
    if (!contextMenu.classList.contains('open')) {
      await loadProcesses();
    }
  }, 3000);

  // Actualizaciones del monitoreo (en vivo)
  API.onMonitorUpdate((data) => {
    rules = data.rules || rules;
    states = data.states || states;
    renderRules();
    renderProcesses(); // resaltar los que ya tienen regla
  });


  // Click derecho en una fila
  processBody.addEventListener('contextmenu', (e) => {
    const row = e.target.closest('tr');
    if (!row) return;
    e.preventDefault();
    selectedProcess = row.dataset.name;
    contextTitle.textContent = 'Asignar prioridad: ' + selectedProcess;
    contextMenu.style.left = e.clientX + 'px';
    contextMenu.style.top = e.clientY + 'px';
    contextMenu.classList.add('open');
  });

  // Cerrar menu al hacer clic afuera
  document.addEventListener('click', (e) => {
    if (!contextMenu.contains(e.target)) {
      contextMenu.classList.remove('open');
    }
  });

  // Elegir prioridad del menu
  contextMenu.querySelectorAll('.context-menu-item').forEach((item) => {
    item.addEventListener('click', async () => {
      if (!selectedProcess) return;
      await API.addRule(selectedProcess, item.dataset.priority);
      contextMenu.classList.remove('open');
      await loadRules();
      await loadProcesses();
    });
  });
}

async function loadProcesses() {
  try {
    const list = await API.getProcessList();
    allProcesses = Array.isArray(list) ? list : [];
    allProcesses.sort((a, b) => (a.ProcessName || '').localeCompare(b.ProcessName || ''));
    renderProcesses();
  } catch (e) {
    console.error('Error cargando procesos:', e);
  }
}

async function loadRules() {
  rules = await API.getRules();
  renderRules();
}

function renderProcesses() {
  processBody.innerHTML = '';
  allProcesses.forEach((p) => {
    const name = p.ProcessName || '';
    const current = p.PriorityClass || '-';
    const hasRule = Object.prototype.hasOwnProperty.call(rules, name);

    const tr = document.createElement('tr');
    tr.dataset.name = name;
    if (hasRule) tr.className = 'ruled';

    const tdName = document.createElement('td');
    tdName.textContent = name;

    const tdCur = document.createElement('td');
    tdCur.textContent = current;

    tr.appendChild(tdName);
    tr.appendChild(tdCur);
    processBody.appendChild(tr);
  });
}

function renderRules() {
  rulesBody.innerHTML = '';
  Object.keys(rules).forEach((name) => {
    const target = rules[name];
    const state = states[name] || {};
    const current = state.current !== undefined && state.current !== null ? state.current : '-';
    const running = state.running === true;

    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.textContent = name;

    const tdTarget = document.createElement('td');
    tdTarget.textContent = target || '-';

    const tdCurrent = document.createElement('td');
    tdCurrent.textContent = current;

    const tdStatus = document.createElement('td');
    const count = state.count !== undefined && state.count !== null ? state.count : 0;
    const applied = state.applied !== undefined && state.applied !== null ? state.applied : 0;
    // Comparar adecuadamente: si ambos son undefined/tratados como cadena, manejarlo
    const currentMatch = running && current !== '-' && target !== '-' ? current === target : false;
    tdStatus.textContent = running
      ? currentMatch
        ? `OK (${count} procesos)`
        : 'Ajustando'
      : 'No detectado';
    // Color: solo verde/oscuro si hay una coincidencia real, amarillo si está ajustándose, gris si no hay detección
    tdStatus.style.color = running ? (currentMatch ? '#2e7d32' : '#e69500') : '#999';

    const tdAction = document.createElement('td');
    const btn = document.createElement('button');
    btn.textContent = 'Eliminar';
    btn.addEventListener('click', async () => {
      await API.removeRule(name);
      await loadRules();
      await loadProcesses();
    });
    tdAction.appendChild(btn);

    tr.appendChild(tdName);
    tr.appendChild(tdTarget);
    tr.appendChild(tdCurrent);
    tr.appendChild(tdStatus);
    tr.appendChild(tdAction);

    rulesBody.appendChild(tr);
  });
}

init();
