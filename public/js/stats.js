import { state } from './state.js';

// Elementos
const rankUsersEl = document.getElementById('rankUsers');
const rankCommandsEl = document.getElementById('rankCommands');
const lastSuperChatBox = document.getElementById('lastSuperChatBox');
const demoBarContainer = document.getElementById('demoProgressContainer');
const demoBar = document.getElementById('demoProgressBar');
const demoPanel = document.getElementById('democracyPanel');
const democracyVotesList = document.getElementById('democracyVotesList');

export function renderStats(data) {
  renderRankUsers(data.topUsers);
  renderRankCommands(data.topCommands);
  renderLastSuperChat(data.lastSuperChat);
}

function renderRankUsers(usersArray) {
  if (!usersArray || usersArray.length === 0) {
    rankUsersEl.innerHTML = '<li class="text-gray-500 italic">Ninguém jogou ainda...</li>';
    return;
  }
  rankUsersEl.innerHTML = usersArray.map((u, index) => {
    let icon = `<span class="text-gray-500 w-4 inline-block text-center">${index + 1}.</span>`;
    if (index === 0) icon = '<i class="fa-solid fa-trophy text-yellow-400 w-4"></i>';
    return `<li class="flex justify-between items-center bg-slate-800/50 px-2 py-1 rounded hover:bg-slate-700 transition"><div class="truncate text-gray-300">${icon} <span class="font-bold ml-1">${u[0]}</span></div><div class="text-blue-400 font-mono font-bold">${u[1]}</div></li>`;
  }).join('');
}

function renderRankCommands(cmdArray) {
  if (!cmdArray || cmdArray.length === 0) {
    rankCommandsEl.innerHTML = '<li class="text-gray-500 italic">Nada usado...</li>';
    return;
  }
  rankCommandsEl.innerHTML = cmdArray.map((c) => `<li class="flex justify-between items-center px-1 border-b border-slate-800 last:border-0"><span class="text-emerald-300 font-mono text-[11px]">${c[0]}</span><span class="text-gray-400 text-[10px]">${c[1]}x</span></li>`).join('');
}

function renderLastSuperChat(sc) {
  if (!sc) {
    lastSuperChatBox.classList.add('hidden');
    return;
  }
  lastSuperChatBox.classList.remove('hidden');
  document.getElementById('scHighlightUser').innerHTML = `<span class="text-yellow-300">${sc.user}</span> <span class="text-green-400 text-xs bg-black/30 px-1 rounded ml-1">${sc.amount}</span>`;
  document.getElementById('scHighlightMsg').innerText = sc.message || "Sem mensagem";
}

export function toggleDemocracyUI(show) {
  if (show && state.isListening) {
    demoBarContainer.classList.remove('hidden');
    demoPanel.classList.remove('hidden');
  } else {
    demoBarContainer.classList.add('hidden');
    demoPanel.classList.add('hidden');
  }
}

export function updateDemocracyRound(data) {
  toggleDemocracyUI(true);
  renderDemocracyVotes(data.votes);

  // Animação da barra
  demoBar.style.transition = 'none';
  demoBar.style.width = '0%';
  void demoBar.offsetWidth; // force reflow
  demoBar.style.transition = `width ${data.duration}ms linear`;
  demoBar.style.width = '100%';
}

export function renderDemocracyVotes(votesObj) {
  const votesArray = Object.entries(votesObj).sort((a, b) => b[1] - a[1]);
  
  if (votesArray.length === 0) { 
    democracyVotesList.innerHTML = '<li class="text-gray-500 italic text-[10px] col-span-2">Aguardando votos...</li>'; 
    return; 
  }
  
  democracyVotesList.innerHTML = votesArray.map((c) => {
    return `<li class="flex justify-between items-center bg-slate-800/80 px-2 py-1 rounded border border-blue-500/20">
              <span class="text-white font-bold font-mono text-[11px]">${c[0]}</span>
              <span class="text-blue-200 font-bold text-[10px] bg-blue-600/50 px-2 rounded-full border border-blue-500">${c[1]}</span>
            </li>`;
  }).join('');
}