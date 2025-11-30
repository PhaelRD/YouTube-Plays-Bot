import { currentConfig, state } from './state.js';

const commandsListEl = document.getElementById('commandsList');
const logsDiv = document.getElementById('logs');

export function switchTab(tab) {
  state.activeTab = tab;
  ['commands', 'superchat', 'settings'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    const isActive = (tab === t);
    let borderColor = 'border-transparent';
    if(isActive) borderColor = (t === 'superchat' ? 'border-yellow-500' : (t === 'settings' ? 'border-gray-500' : 'border-blue-500'));
    el.className = `flex-1 py-3 text-sm font-bold border-b-2 transition ${isActive ? `${borderColor} text-white bg-slate-700/50` : 'border-transparent text-slate-400 hover:text-white'}`;
  });

  const settingsDiv = document.getElementById('settingsPanel');
  const btnAdd = document.getElementById('btnAdd');
  const desc = document.getElementById('tabDescription');

  if (tab === 'settings') {
    commandsListEl.classList.add('hidden');
    settingsDiv.classList.remove('hidden');
    btnAdd.classList.add('hidden');
    desc.innerText = "Backups, Voz e Ajustes";
    updateInputsFromConfig();
  } else {
    commandsListEl.classList.remove('hidden');
    settingsDiv.classList.add('hidden');
    btnAdd.classList.remove('hidden');
    desc.innerText = tab === 'commands' ? "Comandos de Chat" : "Ações de SuperChat";
    renderList();
  }
}

export function renderList() {
  commandsListEl.innerHTML = '';
  if (state.activeTab === 'settings') return;

  const isCmd = (state.activeTab === 'commands');
  const list = isCmd ? currentConfig.COMMANDS : currentConfig.SUPERCHAT_COMMANDS;
  if (!list) return;

  Object.keys(list).sort().forEach(key => {
    const item = list[key];
    const isModeSwitch = (key === '!anarquia' || key === '!democracia');
    const typeField = isCmd ? 'type' : 'actionType';
    const currentType = item[typeField] || 'tap';

    const row = document.createElement('div');
    row.className = `flex flex-col md:flex-row gap-2 items-center p-2 rounded-lg border bg-slate-800 border-slate-600 shadow-sm`;

    // HTML Interno usando Data Attributes para Eventos
    let middleHtml = '';
    let durationHtml = '';

    if (isModeSwitch) {
        middleHtml = `
            <div class="flex-1 flex justify-center items-center bg-yellow-900/20 border border-yellow-600/30 p-2 rounded shrink-0 h-full min-w-[150px]">
               <span class="text-[10px] font-bold text-yellow-500 uppercase tracking-wider flex items-center gap-2">
                 <i class="fa-solid fa-repeat"></i> Troca de Modo
               </span>
            </div>
        `;
        durationHtml = `<div class="w-14"></div>`; 
    } else {
        middleHtml = `
          <div class="flex items-center gap-2 bg-black/20 p-1.5 rounded shrink-0">
             <select data-action="edit" data-key="${key}" data-field="${typeField}" class="bg-slate-700 text-white text-xs p-1.5 rounded cursor-pointer border border-slate-600 focus:border-blue-500 outline-none">
                <option value="tap" ${currentType==='tap'?'selected':''}>Tap</option>
                <option value="hold" ${currentType==='hold'?'selected':''}>Hold</option>
                <option value="click" ${currentType==='click'?'selected':''}>Click</option>
             </select>
             <div class="relative group">
                <button data-action="record" data-key="${key}" class="w-8 h-8 rounded bg-slate-600 hover:bg-red-500 text-white transition flex items-center justify-center border border-slate-500"><i class="fa-solid fa-record-vinyl text-xs pointer-events-none"></i></button>
             </div>
             <div class="text-xs font-mono font-bold text-green-400 w-16 text-center truncate px-1">${currentType==='click'?'MOUSE':(item.key || '?')}</div>
          </div>
        `;
        durationHtml = `
         <div class="flex flex-col items-center group relative">
           <span class="text-[8px] uppercase text-gray-500 font-bold mb-0.5">Dur(ms)</span>
           <input type="number" value="${item.duration||0}" data-action="edit" data-key="${key}" data-field="duration" class="bg-slate-900 text-white text-xs w-14 text-center border border-slate-600 rounded focus:border-blue-500 outline-none py-1">
         </div>`;
    }

    row.innerHTML = `
      <div class="flex-1 w-full flex items-center gap-2 overflow-hidden">
        ${isCmd ? `<input type="checkbox" data-action="toggle" data-key="${key}" ${item.enabled ? 'checked' : ''} class="w-5 h-5 accent-blue-500 cursor-pointer shrink-0">` : '<i class="fa-solid fa-dollar-sign text-yellow-500 shrink-0 px-1"></i>'}
        <div class="flex-1 min-w-0">
          <div class="font-bold ${isCmd?'text-blue-400':'text-yellow-400'} truncate">${key}</div>
          ${isCmd 
             ? `<input type="text" value="${item.description || ''}" data-action="edit" data-key="${key}" data-field="description" class="bg-transparent text-[11px] text-slate-400 w-full outline-none border-b border-transparent hover:border-slate-600 focus:border-blue-500 transition" placeholder="Descrição...">`
             : `<div class="text-xs text-gray-400 flex items-center gap-1">Min: <input type="number" value="${item.minAmount||1}" data-action="edit" data-key="${key}" data-field="minAmount" class="bg-slate-900 w-12 text-center rounded border border-slate-600 text-xs py-0.5"></div>`
          }
        </div>
      </div>
      ${middleHtml}
      <div class="flex items-center gap-2 shrink-0 ml-1">
         ${durationHtml}
         ${isCmd ? `
         <div class="flex flex-col items-center">
           <span class="text-[8px] uppercase text-red-400 font-bold mb-0.5">CD(ms)</span>
           <input type="number" value="${item.cooldown||1000}" data-action="edit" data-key="${key}" data-field="cooldown" class="bg-slate-900 text-red-200 text-xs w-14 text-center border border-slate-600 rounded focus:border-red-500 outline-none py-1">
         </div>` : ''}
         <div class="w-[1px] h-8 bg-slate-700 mx-1"></div>
         <button data-action="test" data-key="${key}" class="bg-slate-700 hover:bg-emerald-600 text-white w-8 h-8 rounded flex items-center justify-center transition shadow"><i class="fa-solid fa-play text-xs pointer-events-none"></i></button>
         <button data-action="delete" data-key="${key}" class="bg-slate-700 hover:bg-red-600 text-white w-8 h-8 rounded flex items-center justify-center transition shadow"><i class="fa-solid fa-trash text-xs pointer-events-none"></i></button>
      </div>
    `;
    commandsListEl.appendChild(row);
  });
}

export function updateInputsFromConfig() {
  document.getElementById('liveIdInput').value = currentConfig.LIVE_ID || "";
  document.getElementById('channelIdInput').value = currentConfig.CHANNEL_ID || "";
  document.getElementById('chkDryRun').checked = currentConfig.DRY_RUN;
  document.getElementById('globalCooldownInput').value = currentConfig.GLOBAL_COOLDOWN_MS || 500;
  document.getElementById('userCooldownInput').value = currentConfig.PER_USER_COOLDOWN_MS || 2000;
  document.getElementById('democracyIntervalInput').value = currentConfig.DEMOCRACY_INTERVAL_MS || 5000;
  
  const radios = document.getElementsByName('gameMode');
  for(let r of radios) {
      if(r.value === currentConfig.GAME_MODE) r.checked = true;
  }
  document.getElementById('trustedUsersInput').value = (currentConfig.TRUSTED_USERS || []).join(', ');
}

export function addLog(msg, type = 'info') {
  let colorClass = "text-slate-300";
  if (type === 'error') colorClass = "text-red-400 font-bold";
  if (type === 'success') colorClass = "text-emerald-400 font-bold";
  if (type === 'warning') colorClass = "text-yellow-400";
  if (type === 'action') colorClass = "text-blue-300 italic";
  
  const d = document.createElement('div');
  d.innerHTML = `<span class="text-[10px] text-slate-500 mr-2">${new Date().toLocaleTimeString()}</span><span class="${colorClass}">${msg}</span>`;
  d.className = "text-xs border-l-2 border-slate-700 pl-2 py-0.5 hover:bg-white/5 transition";
  logsDiv.appendChild(d);
  logsDiv.scrollTop = logsDiv.scrollHeight;
}

// Modal Helpers
export function toggleHelpModal() { document.getElementById('helpModal').classList.toggle('hidden'); }
export function openCreateModal() { 
    document.getElementById('createCmdModal').classList.remove('hidden'); 
    setTimeout(() => document.getElementById('newCmdName').focus(), 100);
}
export function closeCreateModal() { 
    document.getElementById('createCmdModal').classList.add('hidden'); 
    document.getElementById('newCmdName').value = '';
}