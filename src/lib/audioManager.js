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

// Escolhe uma voz masculina em português, conforme o que o aparelho oferece:
// Windows/Edge (Antonio, Daniel, Donato, Fabio, Julio, Humberto, Nicolau, Valerio),
// Apple (Felipe), Android/Chrome (variantes pt-br-x-ptd / pt-br-x-pte, masculinas).
const NOMES_MASCULINOS = /antonio|ant[oô]nio|daniel|donato|fabio|f[aá]bio|julio|j[uú]lio|humberto|nicolau|valerio|val[eé]rio|felipe|thiago|leandro|ricardo|ptd|pte|male|masculin/i;
const NOMES_FEMININOS = /maria|francisca|luciana|fernanda|leila|let[ií]cia|manuela|thalita|yara|brenda|elza|giovanna|female|feminin/i;

export function escolherVozMasculina(voices) {
  const pt = voices.filter(v => /^pt[-_]?/i.test(v.lang));
  const br = pt.filter(v => /br/i.test(v.lang));
  const lista = br.length ? br : pt;
  const masculinas = lista.filter(v => NOMES_MASCULINOS.test(v.name) && !NOMES_FEMININOS.test(v.name));
  // Prefere vozes neurais/online (soam mais naturais) quando houver
  const natural = masculinas.find(v => /natural|online|neural/i.test(v.name));
  return natural || masculinas[0] || lista.find(v => !NOMES_FEMININOS.test(v.name)) || lista[0] || null;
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
      utterance.volume = 0.065;
      const voz = escolherVozMasculina(window.speechSynthesis.getVoices());
      utterance.voice = voz;
      // Voz masculina de verdade: tom natural. Sem voz masculina no aparelho: tom bem grave.
      utterance.pitch = voz && NOMES_MASCULINOS.test(voz.name) ? 0.9 : 0;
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


// ---- Toque de chamada de elevador ("ding" de chegada ao andar, duas vezes) ----
// Gerado no próprio aparelho com Web Audio; não precisa de arquivo.
let audioCtx = null;

function sino(ctx, destino, freq, t0, duracao, ganho) {
  // Parciais de sino suave: fundamental + harmônicos que decaem mais rápido
  [[1, 1], [2.0, 0.3], [3.01, 0.12], [4.16, 0.05]].forEach(([mult, amp], i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    const fim = t0 + duracao / (1 + i * 0.7);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(ganho * amp, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, fim);
    osc.connect(g);
    g.connect(destino);
    osc.start(t0);
    osc.stop(fim + 0.05);
  });
}

export function tocarChamada() {
  return new Promise((resolve) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return resolve();
      audioCtx = audioCtx || new Ctx();
      const ctx = audioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      const t = ctx.currentTime + 0.05;
      sino(ctx, master, 1318.5, t, 1.5, 0.5);        // ding (Mi agudo)
      sino(ctx, master, 1046.5, t + 0.45, 1.8, 0.5); // dong (Dó agudo): chamada de elevador
      setTimeout(resolve, 2300);
    } catch {
      resolve();
    }
  });
}

// Chamada por voz: toque de chamada seguido da frase falada
export async function chamarPorVoz(text) {
  stopAllAudio();
  const token = stopToken;
  await tocarChamada();
  if (token !== stopToken) return; // cancelado durante o toque
  await speakPromise(text);
}

export function isPlaying() {
  return currentAudio !== null || window.speechSynthesis?.speaking;
}