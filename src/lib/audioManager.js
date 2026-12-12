// Global audio manager for controlling playback and chaining
let currentAudio = null;
let audioQueue = [];
let onEndedCallback = null;
let stopToken = 0;

// Muda a cada parada; encadeamentos em andamento checam para saber se foram cancelados
export const getStopToken = () => stopToken;

export function stopAllAudio() {
  stopToken += 1;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  audioQueue = [];
  onEndedCallback = null;
  window.speechSynthesis?.cancel();
}

export function playAudio(url, onEnded) {
  stopAllAudio();
  if (!url) return Promise.resolve();
  
  return new Promise((resolve) => {
    const audio = new Audio(url);
    audio.volume = 0.35;
    currentAudio = audio;
    
    const finish = () => {
      currentAudio = null;
      if (onEnded) onEnded();
      resolve();
    };
    
    audio.onended = finish;
    audio.onerror = finish;
    
    audio.play().catch(() => {
      currentAudio = null;
      resolve();
    });
  });
}

export function playChainedAudio(url1, url2) {
  stopAllAudio();
  if (!url1 && !url2) return;
  if (!url1) {
    playAudio(url2);
    return;
  }
  
  playAudio(url1, () => {
    if (url2) {
      const audio2 = new Audio(url2);
      audio2.volume = 0.35;
      currentAudio = audio2;
      audio2.onended = () => { currentAudio = null; };
      audio2.play().catch(() => { currentAudio = null; });
    }
  });
}

// Expande abreviações de patentes militares para evitar soletração
function normalizarTextoTTS(text) {
  const patentes = {
    'SD\\.?': 'Soldado',
    'CB\\.?': 'Cabo',
    'SGT\\.?': 'Sargento',
    '3º SGT\\.?': 'Terceiro Sargento',
    '2º SGT\\.?': 'Segundo Sargento',
    '1º SGT\\.?': 'Primeiro Sargento',
    'SST\\.?': 'Subtenente',
    'ST\\.?': 'Subtenente',
    'TEN\\.?': 'Tenente',
    '2º TEN\\.?': 'Segundo Tenente',
    '1º TEN\\.?': 'Primeiro Tenente',
    'CAP\\.?': 'Capitão',
    'MAJ\\.?': 'Major',
    'TC\\.?': 'Tenente Coronel',
    'CEL\\.?': 'Coronel',
    'BM\\.?': 'Bombeiro Militar',
  };

  let result = text;
  for (const [abbr, full] of Object.entries(patentes)) {
    result = result.replace(new RegExp(`\\b${abbr}\\b`, 'gi'), full);
  }
  return result;
}

// Fala o texto e resolve quando terminar (ou se falhar). Não interrompe o que já toca.
export function speakPromise(text) {
  text = normalizarTextoTTS(text);
  return new Promise((resolve) => {
    if (!window.speechSynthesis) return resolve();
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    const timeout = setTimeout(finish, 30000);

    const doSpeak = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 0.72;
      utterance.pitch = 0;
      utterance.volume = 0.065;

      const voices = window.speechSynthesis.getVoices();

      // 1) Prioridade: Microsoft Maria pt-BR
      const mariaVoice = voices.find(v => /maria/i.test(v.name) && (v.lang === 'pt-BR' || v.lang === 'pt_BR'));
      // 2) Qualquer pt-BR alternativo
      const ptVoices = voices.filter(v => v.lang === 'pt-BR' || v.lang === 'pt_BR' || v.lang.startsWith('pt'));
      const fallbackVoice = ptVoices[0] || null;

      utterance.voice = mariaVoice || fallbackVoice;
      utterance.onend = () => { clearTimeout(timeout); finish(); };
      utterance.onerror = () => { clearTimeout(timeout); finish(); };
      window.speechSynthesis.speak(utterance);
    };

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      doSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        doSpeak();
      };
    }
  });
}

export function speakText(text) {
  stopAllAudio();
  speakPromise(text);
}

// Toca um arquivo e resolve ao terminar, sem interromper o que já toca (usado em sequências)
export function playOne(url) {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    audio.volume = 0.35;
    currentAudio = audio;
    const finish = () => { if (currentAudio === audio) currentAudio = null; resolve(); };
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  });
}

export function isPlaying() {
  return currentAudio !== null || window.speechSynthesis?.speaking;
}