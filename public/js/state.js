import { io } from "https://cdn.socket.io/4.7.2/socket.io.esm.min.js";

// Inicializa o Socket
export const socket = io();

export const DEFAULT_CONFIG = {
  LIVE_ID: "", CHANNEL_ID: "", DRY_RUN: false,
  GAME_MODE: 'anarchy',
  DEMOCRACY_INTERVAL_MS: 5000,
  GLOBAL_COOLDOWN_MS: 500, PER_USER_COOLDOWN_MS: 2000, TRUSTED_USERS: [],
  COMMANDS: {
    '!pular': { enabled: true, type: 'tap', key: 'space', cooldown: 1000, duration: 100, description: "Pular" }
  },
  SUPERCHAT_COMMANDS: {}
};

// Estado reativo
export let currentConfig = JSON.parse(JSON.stringify(DEFAULT_CONFIG));

// Variáveis de controle de execução
export const state = {
  activeTab: 'commands',
  isListening: false,
  recordingKeyTarget: null
};

export function updateConfig(newConfig) {
  currentConfig = newConfig;
}

export function setRecordingTarget(key) {
  state.recordingKeyTarget = key;
}