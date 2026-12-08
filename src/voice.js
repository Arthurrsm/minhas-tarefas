// Reconhecimento de voz 100% offline (Whisper rodando localmente)
(() => {
  const mic = document.getElementById('mic'), input = document.getElementById('title');
  const worker = new Worker('stt-worker.js', { type: 'module' });
  let rec = null, chunks = [], stream = null, ready = false, busy = false, wait = null;

  const set = (state) => { mic.innerHTML = state === 'rec' ? ICONS.stop : state === 'busy' ? ICONS.loader : ICONS.mic; mic.className = state === 'rec' || state === 'busy' ? state : ''; };
  worker.postMessage({ type: 'warmup' });
  set('busy'); mic.title = 'Carregando reconhecimento de voz...';

  worker.onmessage = (e) => {
    const d = e.data;
    if (d.type === 'ready') { ready = true; set(); mic.title = 'Clique, fale e clique de novo para parar'; }
    if (d.type === 'result') {
      busy = false; set(); mic.title = 'Clique, fale e clique de novo para parar';
      if (d.text) { input.value = (input.value ? input.value.trim() + ' ' : '') + d.text; input.focus(); }
    }
    if (d.type === 'error') { busy = false; set(); alert('Erro no reconhecimento de voz: ' + d.message); }
  };

  async function toPcm(blob) {
    const ctx = new AudioContext({ sampleRate: 16000 });
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    ctx.close();
    return buf.getChannelData(0);
  }

  mic.onclick = async () => {
    if (busy || !ready) return;
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      alert('Não consegui acessar o microfone. Verifique em Configurações do Windows > Privacidade > Microfone se o acesso para apps de área de trabalho está ligado.');
      return;
    }
    chunks = []; rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      busy = true; set('busy'); mic.title = 'Transcrevendo...';
      try { worker.postMessage({ type: 'run', audio: await toPcm(new Blob(chunks)) }); }
      catch (err) { busy = false; set(); alert('Falha ao processar o áudio: ' + err.message); }
    };
    rec.start(); set('rec'); mic.title = 'Gravando... clique para parar';
  };
})();
