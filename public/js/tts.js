let ttsVoices = [];
const synth = window.speechSynthesis;

export function initTTS() {
  if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = loadVoices;
  }
  loadVoices();
  loadLocalTTS();
}

export function loadVoices() {
  ttsVoices = synth.getVoices();
  const voiceSelect = document.getElementById('ttsVoice');
  if (!voiceSelect) return;
  
  const savedVoice = localStorage.getItem('bot_tts_voice');
  voiceSelect.innerHTML = '<option value="">Selecione...</option>';
  
  // Ordena PT-BR primeiro
  ttsVoices.sort((a, b) => (a.lang.includes('pt') ? -1 : 1) - (b.lang.includes('pt') ? -1 : 1));
  
  ttsVoices.forEach((voice, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = `${voice.name} (${voice.lang})`;
    if (voice.name === savedVoice) option.selected = true;
    voiceSelect.appendChild(option);
  });
}

export function saveLocalTTS() {
  const enabled = document.getElementById('ttsEnabled').checked;
  const voiceIndex = document.getElementById('ttsVoice').value;
  const volume = document.getElementById('ttsVolume').value;
  
  if (ttsVoices[voiceIndex]) {
    localStorage.setItem('bot_tts_voice', ttsVoices[voiceIndex].name);
  }
  localStorage.setItem('bot_tts_enabled', enabled);
  localStorage.setItem('bot_tts_volume', volume);
  
  document.getElementById('volValue').innerText = Math.round(volume * 100) + "%";
}

export function loadLocalTTS() {
  const enabled = localStorage.getItem('bot_tts_enabled') === 'true';
  const volume = localStorage.getItem('bot_tts_volume') || 1;
  
  const elEnabled = document.getElementById('ttsEnabled');
  if (elEnabled) {
    elEnabled.checked = enabled;
    document.getElementById('ttsVolume').value = volume;
    document.getElementById('volValue').innerText = Math.round(volume * 100) + "%";
  }
}

export function speakText(text) {
  const enabled = document.getElementById('ttsEnabled').checked;
  if (!enabled) return;
  
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voiceIndex = document.getElementById('ttsVoice').value;
  const volume = document.getElementById('ttsVolume').value;
  
  if (ttsVoices[voiceIndex]) utterance.voice = ttsVoices[voiceIndex];
  utterance.volume = volume;
  utterance.rate = 1.1;
  synth.speak(utterance);
}