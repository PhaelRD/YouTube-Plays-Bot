import { socket, currentConfig, updateConfig, state, setRecordingTarget, DEFAULT_CONFIG } from './state.js';
import * as UI from './ui.js';
import * as TTS from './tts.js';
import * as Stats from './stats.js';

// ================= INITIALIZATION =================
document.addEventListener('DOMContentLoaded', () => {
    TTS.initTTS();
    setupEventListeners();
    UI.renderList();
});

// ================= SOCKET EVENTS =================
socket.on('init_data', (data) => {
    if (data.config && data.config.COMMANDS) updateConfig(data.config);
    UI.updateInputsFromConfig();
    UI.renderList();
    updateStatusUI(data.status);
    UI.addLog("Conectado ao servidor.", "success");
});

socket.on('server_log', (data) => UI.addLog(data.message, data.type));
socket.on('status', (s) => updateStatusUI(s));

socket.on('game_action', (data) => {
    UI.addLog(`🎮 <b>${data.user}</b>: ${data.type}`, data.type === 'SUPERCHAT' ? 'warning' : 'info');
    if (data.type === 'SUPERCHAT') {
        const cleanAmount = data.amount ? data.amount.replace('R$', ' reais') : 'um valor';
        TTS.speakText(`${data.user} mandou ${cleanAmount}. ${data.message || ''}`);
    }
});

socket.on('stats_update', Stats.renderStats);
socket.on('democracy_round', Stats.updateDemocracyRound);
socket.on('democracy_update_votes', (votes) => {
    if (currentConfig.GAME_MODE === 'democracy') Stats.renderDemocracyVotes(votes);
});

socket.on('config_sync', (newConfig) => {
    updateConfig(newConfig);
    UI.updateInputsFromConfig();
    const modeName = currentConfig.GAME_MODE === 'anarchy' ? 'ANARQUIA' : 'DEMOCRACIA';
    UI.addLog(`🔄 Modo alterado pelo chat para: ${modeName}`, 'warning');
});

// ================= EVENT LISTENERS SETUP =================
function setupEventListeners() {
    // Função Segura para adicionar eventos sem travar o site
    const safeAddListener = (id, event, handler) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener(event, handler);
        } else {
            console.warn(`⚠️ Aviso: Botão/Elemento '${id}' não encontrado no HTML.`);
        }
    };

    // UI Toggles
    safeAddListener('btnToggle', 'click', toggleListen);
    safeAddListener('btnAdd', 'click', UI.openCreateModal);
    safeAddListener('btnHelp', 'click', UI.toggleHelpModal);
    safeAddListener('btnCloseHelp', 'click', UI.toggleHelpModal);
    safeAddListener('btnResetStats', 'click', resetStats);
    safeAddListener('btnClearLogs', 'click', () => document.getElementById('logs').innerHTML = '');
    
    // Tabs
    safeAddListener('tab-commands', 'click', () => UI.switchTab('commands'));
    safeAddListener('tab-superchat', 'click', () => UI.switchTab('superchat'));
    safeAddListener('tab-settings', 'click', () => UI.switchTab('settings'));

    // Config Inputs
    const pushConfigElements = [
        'liveIdInput', 'channelIdInput', 'chkDryRun', 
        'globalCooldownInput', 'userCooldownInput', 'democracyIntervalInput',
        'trustedUsersInput'
    ];
    pushConfigElements.forEach(id => {
        const el = document.getElementById(id);
        if(el) el.addEventListener('change', pushConfig);
    });
    
    document.querySelectorAll('input[name="gameMode"]').forEach(el => {
        el.addEventListener('change', pushConfig);
    });

    // TTS
    safeAddListener('ttsEnabled', 'change', TTS.saveLocalTTS);
    safeAddListener('ttsVoice', 'change', TTS.saveLocalTTS);
    safeAddListener('ttsVolume', 'change', TTS.saveLocalTTS);
    safeAddListener('btnTestTTS', 'click', () => TTS.speakText("Teste de voz."));

    // Modal Create Command
    safeAddListener('btnCloseCreate', 'click', UI.closeCreateModal);
    safeAddListener('btnCancelCreate', 'click', UI.closeCreateModal);
    safeAddListener('btnConfirmCreate', 'click', confirmCreateCommand);
    
    const newCmdInput = document.getElementById('newCmdName');
    if (newCmdInput) {
        newCmdInput.addEventListener('keydown', (e) => {
            if(e.key === 'Enter') confirmCreateCommand();
        });
    }

    // Backup
    safeAddListener('btnExport', 'click', exportConfig);
    safeAddListener('btnImport', 'click', () => document.getElementById('importFile').click());
    safeAddListener('importFile', 'change', importConfig);

    // Recording Overlay
    safeAddListener('recordingOverlay', 'click', handleOverlayClick);
    safeAddListener('btnStopRecording', 'click', (e) => stopRecording(e));
    document.addEventListener('keydown', handleRecordingKeydown);

    // DELEGATION: Lista de Comandos
    const listContainer = document.getElementById('commandsList');
    if (listContainer) {
        listContainer.addEventListener('click', handleListClick);
        listContainer.addEventListener('change', handleListChange);
    }
}

// ================= LOGIC FUNCTIONS =================

// Connection
function toggleListen() {
    if (state.isListening) {
        socket.emit('stop_listen');
    } else {
        const l = document.getElementById('liveIdInput').value;
        const c = document.getElementById('channelIdInput').value;
        if(!l && !c) { UI.addLog("Preencha ID!", "error"); return; }
        socket.emit('start_listen', { liveId: l, channelId: c });
        UI.addLog("Conectando...", "info");
    }
}

function updateStatusUI(status) {
    state.isListening = (status === 'listening');
    const btnToggle = document.getElementById('btnToggle');
    if(btnToggle) {
        document.getElementById('statusText').innerHTML = state.isListening ? "🟢 ONLINE" : "🔴 OFFLINE";
        btnToggle.innerHTML = state.isListening ? '<i class="fa-solid fa-power-off"></i> <span>PARAR</span>' : '<i class="fa-solid fa-power-off"></i> <span>CONECTAR</span>';
        btnToggle.className = state.isListening 
            ? "px-6 py-2 rounded-lg font-bold text-white bg-red-600 hover:bg-red-500 shadow-lg flex items-center gap-2" 
            : "px-6 py-2 rounded-lg font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg flex items-center gap-2";
    }

    if(!state.isListening) Stats.toggleDemocracyUI(false);
}

function pushConfig() {
    currentConfig.LIVE_ID = document.getElementById('liveIdInput').value;
    currentConfig.CHANNEL_ID = document.getElementById('channelIdInput').value;
    currentConfig.DRY_RUN = document.getElementById('chkDryRun').checked;
    currentConfig.GLOBAL_COOLDOWN_MS = parseInt(document.getElementById('globalCooldownInput').value) || 500;
    currentConfig.PER_USER_COOLDOWN_MS = parseInt(document.getElementById('userCooldownInput').value) || 2000;
    currentConfig.DEMOCRACY_INTERVAL_MS = parseInt(document.getElementById('democracyIntervalInput').value) || 5000;

    const radios = document.getElementsByName('gameMode');
    for(let r of radios) { if(r.checked) currentConfig.GAME_MODE = r.value; }

    const trustedStr = document.getElementById('trustedUsersInput').value;
    currentConfig.TRUSTED_USERS = trustedStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
    
    socket.emit('update_config', currentConfig);
}

function exportConfig() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentConfig, null, 2));
    const anchor = document.createElement('a');
    anchor.href = dataStr; anchor.download = "config_bot.json";
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
}

function importConfig(e) {
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const imported = JSON.parse(evt.target.result);
            if(!imported.COMMANDS) throw new Error("Inválido");
            updateConfig(imported);
            pushConfig();
            UI.updateInputsFromConfig();
            UI.renderList();
            UI.addLog("Arquivo carregado com sucesso", "success");
        } catch(err) { UI.addLog("Erro: " + err.message, "error"); }
    };
    reader.readAsText(file); e.target.value = '';
}

function resetStats() { 
    if(confirm("Zerar Rankings?")) socket.emit('reset_stats'); 
}

// Command Management
function confirmCreateCommand() {
    const input = document.getElementById('newCmdName');
    const rawName = input.value.trim();
    if (!rawName) return alert("Digite um nome.");

    const keyName = rawName.startsWith('!') ? rawName : '!' + rawName;
    const list = state.activeTab === 'commands' ? currentConfig.COMMANDS : currentConfig.SUPERCHAT_COMMANDS;

    if (list[keyName]) return alert("Já existe!");
    
    if(state.activeTab === 'commands') {
        list[keyName] = { enabled: true, type: 'tap', key: 'space', cooldown: 1000, duration: 100, description: "Novo" };
    } else {
        list[keyName] = { minAmount: 5, actionType: 'tap', key: 'space', duration: 1000 };
    }
    
    pushConfig(); UI.renderList(); UI.closeCreateModal();
    UI.addLog(`Comando ${keyName} criado.`, "success");
}

function handleListClick(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const action = btn.dataset.action;
    const key = btn.dataset.key;
    if (!action || !key) return;

    if (action === 'delete') {
        if(!confirm(`Apagar ${key}?`)) return;
        const list = state.activeTab === 'commands' ? currentConfig.COMMANDS : currentConfig.SUPERCHAT_COMMANDS;
        delete list[key];
        pushConfig(); UI.renderList();
    } else if (action === 'test') {
        UI.addLog(`Enviando teste: ${key}...`, "info");
        socket.emit('test_command', key);
    } else if (action === 'record') {
        setRecordingTarget(key);
        document.getElementById('recordingOverlay').classList.remove('hidden');
    }
}

function handleListChange(e) {
    const el = e.target;
    const action = el.dataset.action;
    const key = el.dataset.key;
    const field = el.dataset.field;

    if (action === 'toggle') {
        if(state.activeTab === 'commands') { 
            currentConfig.COMMANDS[key].enabled = el.checked; 
            pushConfig(); 
        }
    } else if (action === 'edit') {
        let val = el.value;
        if(el.type === 'number') val = parseFloat(val);
        
        const list = state.activeTab === 'commands' ? currentConfig.COMMANDS : currentConfig.SUPERCHAT_COMMANDS;
        list[key][field] = val;
        
        pushConfig();
        if(field === 'type' || field === 'actionType') UI.renderList();
    }
}

function handleRecordingKeydown(e) {
    if (!state.recordingKeyTarget) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { stopRecording(); return; }
    
    let k = e.key.toLowerCase();
    const m = {' ': 'space', 'arrowup': 'up', 'arrowdown': 'down', 'arrowleft': 'left', 'arrowright': 'right', 'enter': 'enter'};
    if (m[k] || m[e.code.toLowerCase()]) k = m[k] || m[e.code.toLowerCase()];
    if (e.code === 'Space') k = 'space';
    
    applyRecording(k, 'key');
}

function handleOverlayClick(e) {
    if (!state.recordingKeyTarget || e.target.tagName === 'BUTTON') return;
    applyRecording(null, 'mouse');
}

function applyRecording(val, inputType) {
    const list = state.activeTab === 'commands' ? currentConfig.COMMANDS : currentConfig.SUPERCHAT_COMMANDS;
    if(list[state.recordingKeyTarget]) {
        const typeField = state.activeTab === 'commands' ? 'type' : 'actionType';
        list[state.recordingKeyTarget][typeField] = (inputType === 'mouse') ? 'click' : 'tap';
        list[state.recordingKeyTarget].key = (inputType === 'mouse') ? null : val;
    }
    stopRecording();
    pushConfig();
    UI.renderList();
}

function stopRecording(e) {
    if(e) { e.preventDefault(); e.stopPropagation(); }
    setRecordingTarget(null);
    document.getElementById('recordingOverlay').classList.add('hidden');
}