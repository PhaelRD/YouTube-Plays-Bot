import express from "express";
import http from "http";
import { Server as IOServer } from "socket.io";
import cors from "cors";
import { LiveChat } from "youtube-chat";
import robot from "robotjs"; 
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ================= CONFIGURAÇÃO =================
let CONFIG = {
  PORT: 3000,
  CHANNEL_ID: "", 
  LIVE_ID: "",    
  DRY_RUN: false, 
  
  // MODOS DE JOGO
  GAME_MODE: 'anarchy', // 'anarchy' ou 'democracy'
  DEMOCRACY_INTERVAL_MS: 5000,

  GLOBAL_COOLDOWN_MS: 500,
  PER_USER_COOLDOWN_MS: 2000,
  TRUSTED_USERS: [], 
  COMMANDS: {
    '!pular': { enabled: true, cooldown: 1000, key: 'space', type: 'tap', description: "Pular" },
    // Dica: Adicione '!anarquia' ou '!democracia' aqui pelo Painel para ativá-los no chat normal
  },
  SUPERCHAT_COMMANDS: {
    // Dica: Adicione '!anarquia' aqui pelo Painel para ativar via doação
    '!teleporte': { minAmount: 5.0, actionType: 'hold', key: 'w', duration: 2000 }
  }
};

// ================= ESTATÍSTICAS E VOTAÇÃO =================
let SESSION_STATS = { users: {}, commands: {}, lastSuperChat: null };
let democracyVotes = {}; 
let democracyTimer = null;

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'dashboard.html')); });

const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: "*" } });

let liveChat = null;
let listening = false;

// Cooldowns
const lastGlobalCommand = { time: 0 };
const lastUserCommand = new Map();
const commandLastRan = new Map();

// ================= LOGS E STATS =================
function safeLog(msg, type = 'info') {
  console.log(`[${new Date().toLocaleTimeString()}] ${msg}`);
  io.emit('server_log', { message: msg, type: type });
}

function broadcastStats() {
  const topUsers = Object.entries(SESSION_STATS.users).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topCommands = Object.entries(SESSION_STATS.commands).sort((a, b) => b[1] - a[1]).slice(0, 5);
  io.emit('stats_update', { topUsers, topCommands, lastSuperChat: SESSION_STATS.lastSuperChat });
}

// ================= EXECUÇÃO DE AÇÕES (LÓGICA UNIFICADA) =================
// Esta função decide se é uma troca de modo ou uma tecla
async function executeAnyCommand(cmdName, cmdConfig, user) {
  
  // 1. Verifica se é comando especial de MODO DE JOGO
  if (cmdName === '!anarquia' || cmdName === '!democracia') {
    const targetMode = cmdName === '!anarquia' ? 'anarchy' : 'democracy';
    
    if (CONFIG.GAME_MODE !== targetMode) {
      CONFIG.GAME_MODE = targetMode;
      
      if (targetMode === 'democracy') {
        startDemocracyLoop();
        safeLog(`⚖️ MODO ALTERADO: ${user} iniciou a DEMOCRACIA!`, 'warning');
      } else {
        stopDemocracyLoop();
        safeLog(`🔥 MODO ALTERADO: ${user} iniciou a ANARQUIA!`, 'warning');
      }
      io.emit('config_sync', CONFIG); // Avisa o painel para atualizar visualmente
    } else {
      safeLog(`⚠️ Já estamos no modo ${targetMode} (Pedido por ${user})`, 'info');
    }
    return;
  }

  // 2. Se não for especial, é comando de tecla (RobotJS)
  const modePrefix = CONFIG.DRY_RUN ? "[TESTE] " : "";
  
  // Normaliza o objeto de config (SuperChat usa actionType, Normal usa type)
  const actionType = cmdConfig.type || cmdConfig.actionType || 'tap';
  
  if (actionType === 'tap') {
    if(CONFIG.GAME_MODE === 'anarchy') safeLog(`${modePrefix}⌨️ Tap: ${cmdConfig.key}`, 'action');
    await safeKeyTap(cmdConfig.key);
  }
  else if (actionType === 'hold') {
    if(CONFIG.GAME_MODE === 'anarchy') safeLog(`${modePrefix}⌨️ Hold: ${cmdConfig.key}`, 'action');
    await safeKeyToggleHold(cmdConfig.key, cmdConfig.duration || 500);
  }
  else if (actionType === 'click') {
    if(CONFIG.GAME_MODE === 'anarchy') safeLog(`${modePrefix}🖱️ Click Mouse`, 'action');
    await safeMouseClick();
  }
}

// ================= ROBOT JS WRAPPERS =================
async function safeKeyTap(key) { if (!CONFIG.DRY_RUN && key) { try { robot.keyTap(key); } catch (e) {} } }
async function safeKeyToggleHold(key, ms) {
  if (!CONFIG.DRY_RUN && key) {
    try { robot.keyToggle(key, "down"); setTimeout(() => { try { robot.keyToggle(key, "up"); } catch(e){} }, ms); } catch (e) {}
  } else { await new Promise(r => setTimeout(r, ms)); }
}
async function safeMouseClick() { if (!CONFIG.DRY_RUN) { try { robot.mouseClick(); } catch (e) {} } }

// ================= DEMOCRACIA =================
function startDemocracyLoop() {
  if (democracyTimer) clearInterval(democracyTimer);
  democracyVotes = {}; 
  
  const notifyRoundStart = () => { io.emit('democracy_round', { duration: CONFIG.DEMOCRACY_INTERVAL_MS, votes: democracyVotes }); };

  safeLog(`🗳️ Democracia Iniciada! (${CONFIG.DEMOCRACY_INTERVAL_MS}ms)`, 'warning');
  notifyRoundStart(); 

  democracyTimer = setInterval(async () => {
    let winner = null; let maxVotes = -1;
    for (const [cmd, count] of Object.entries(democracyVotes)) {
      if (count > maxVotes) { maxVotes = count; winner = cmd; }
    }

    if (winner && maxVotes > 0) {
      // Verifica se o vencedor é um comando normal configurado
      const cmdConfig = CONFIG.COMMANDS[winner];
      if (cmdConfig) {
        safeLog(`🏆 Vencedor: ${winner} (${maxVotes} votos)`, 'success');
        // Executa o comando vencedor (pode ser tecla ou troca de modo se configurado)
        await executeAnyCommand(winner, cmdConfig, 'DEMOCRACIA');
        io.emit('game_action', { type: winner, user: 'DEMOCRACIA', mode: 'democracy' });
        
        if (!SESSION_STATS.commands[winner]) SESSION_STATS.commands[winner] = 0;
        SESSION_STATS.commands[winner]++;
        broadcastStats();
      }
    }
    democracyVotes = {};
    notifyRoundStart(); 
  }, CONFIG.DEMOCRACY_INTERVAL_MS);
}

function stopDemocracyLoop() {
  if (democracyTimer) { clearInterval(democracyTimer); democracyTimer = null; }
}

// ================= CHAT NORMAL PROCESSOR =================
async function processNormalCommand(message, author) {
  const parts = message.trim().split(/\s+/);
  const commandKey = parts[0].toLowerCase();
  
  // Verifica se o comando existe na lista NORMAL
  const cmdConfig = CONFIG.COMMANDS[commandKey];
  if (!cmdConfig || !cmdConfig.enabled) return false;
  
  // Filtro de VIPs
  if (CONFIG.TRUSTED_USERS.length > 0 && !CONFIG.TRUSTED_USERS.includes(author)) return false;

  // Verifica Cooldowns (apenas em Anarquia, ou globalmente se desejar)
  if(CONFIG.GAME_MODE !== 'democracy') {
     const now = Date.now();
     if (now - lastGlobalCommand.time < CONFIG.GLOBAL_COOLDOWN_MS) return true; 
     if ((now - (lastUserCommand.get(author)||0)) < CONFIG.PER_USER_COOLDOWN_MS) return true;
     if (cmdConfig.cooldown && (now - (commandLastRan.get(commandKey)||0)) < cmdConfig.cooldown) return true;
     
     lastGlobalCommand.time = now;
     lastUserCommand.set(author, now);
     commandLastRan.set(commandKey, now);
  }

  // Stats
  if (!SESSION_STATS.users[author]) SESSION_STATS.users[author] = 0; SESSION_STATS.users[author]++;

  // SEPARAÇÃO DE MODOS
  if (CONFIG.GAME_MODE === 'democracy') {
    // No modo democracia, contabiliza o voto (inclusive para comandos de troca de modo, se eles estiverem na votação)
    if (!democracyVotes[commandKey]) democracyVotes[commandKey] = 0;
    democracyVotes[commandKey]++;
    io.emit('democracy_update_votes', democracyVotes);
    return true;
  } else {
    // MODO ANARQUIA: Executa imediatamente
    if (!SESSION_STATS.commands[commandKey]) SESSION_STATS.commands[commandKey] = 0; SESSION_STATS.commands[commandKey]++;
    safeLog(`🎮 Comando: ${commandKey} de ${author}`, 'success');
    await executeAnyCommand(commandKey, cmdConfig, author);
    io.emit('game_action', { type: commandKey, user: author, mode: 'anarchy' });
    broadcastStats();
    return true;
  }
}

// ================= SOCKETS & INIT =================
io.on('connection', (socket) => {
  socket.emit('init_data', { config: CONFIG, status: listening ? 'listening' : 'stopped' });
  broadcastStats();

  socket.on('start_listen', async (data) => {
    if(listening) return;
    CONFIG.LIVE_ID = data.liveId; CONFIG.CHANNEL_ID = data.channelId;
    
    try {
      liveChat = new LiveChat(CONFIG.LIVE_ID ? { liveId: CONFIG.LIVE_ID } : { channelId: CONFIG.CHANNEL_ID });
      
      liveChat.on("start", (id) => {
        listening = true; io.emit('status', 'listening');
        safeLog(`🟢 Conectado à Live ID: ${id}`, 'success');
        if (CONFIG.GAME_MODE === 'democracy') startDemocracyLoop();
      });

      liveChat.on("chat", async (chatItem) => {
        const text = (chatItem.message.map ? chatItem.message.map(m => m.text).join("") : chatItem.message).trim();
        const author = chatItem.author.name;

        // === LÓGICA SUPER CHAT ===
        if(chatItem.superchat) {
           const amountStr = chatItem.superchat.amount; // Ex: "R$ 5,00"
           // Tenta extrair o valor numérico (simples)
           const rawVal = parseFloat(amountStr.replace(/[^0-9.,]/g, '').replace(',', '.'));
           
           safeLog(`💰 SC: ${author} (${amountStr}) - Msg: ${text}`, 'success');
           SESSION_STATS.lastSuperChat = { user: author, amount: amountStr, message: text };
           io.emit('game_action', { type: 'SUPERCHAT', user: author, amount: amountStr, message: text });
           broadcastStats();

           // Verifica se a mensagem do SC contém algum comando configurado
           const lowerText = text.toLowerCase();
           for (const [cmdKey, cmdConfig] of Object.entries(CONFIG.SUPERCHAT_COMMANDS)) {
              if (lowerText.includes(cmdKey)) {
                 if (rawVal >= (cmdConfig.minAmount || 0)) {
                    safeLog(`💎 Executando SC Command: ${cmdKey}`, 'warning');
                    await executeAnyCommand(cmdKey, cmdConfig, author);
                 } else {
                    safeLog(`💸 SC insuficiente para ${cmdKey} (Min: ${cmdConfig.minAmount})`, 'info');
                 }
              }
           }
           return;
        }
        
        // === LÓGICA CHAT NORMAL ===
        if (text.startsWith('!')) await processNormalCommand(text, author);
      });

      liveChat.on("error", (err) => { listening = false; io.emit('status', 'error'); stopDemocracyLoop(); safeLog(`❌ Erro YT: ${err.message}`, 'error'); });
      liveChat.on("end", () => { listening = false; io.emit('status', 'stopped'); stopDemocracyLoop(); safeLog("⏹️ Live terminou.", 'warning'); });
      if(!await liveChat.start()) throw new Error("Falha start");

    } catch (e) { listening = false; io.emit('status', 'error'); safeLog(`❌ Falha: ${e.message}`, 'error'); }
  });

  socket.on('stop_listen', () => { if(liveChat) liveChat.stop(); listening = false; stopDemocracyLoop(); io.emit('status', 'stopped'); safeLog("🔴 Parado pelo user", 'warning'); });
  
  socket.on('update_config', (cfg) => { 
    const oldMode = CONFIG.GAME_MODE;
    CONFIG = {...CONFIG, ...cfg}; 
    if (listening && CONFIG.GAME_MODE === 'democracy' && oldMode !== 'democracy') startDemocracyLoop();
    if (listening && CONFIG.GAME_MODE !== 'democracy') stopDemocracyLoop();
  });
  
  socket.on('test_command', async (key) => { 
     if(CONFIG.COMMANDS[key]) await executeAnyCommand(key, CONFIG.COMMANDS[key], 'TESTE');
     else if(CONFIG.SUPERCHAT_COMMANDS[key]) await executeAnyCommand(key, CONFIG.SUPERCHAT_COMMANDS[key], 'TESTE');
  });
  
  socket.on('reset_stats', () => { SESSION_STATS = { users: {}, commands: {}, lastSuperChat: null }; broadcastStats(); });
});

server.listen(CONFIG.PORT, () => { console.log(`🚀 PAINEL: http://localhost:${CONFIG.PORT}`); });