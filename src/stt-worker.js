import { pipeline, env } from './vendor/transformers.min.js';

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = new URL('./models/', self.location.href).href;
env.useBrowserCache = false;
env.backends.onnx.wasm.wasmPaths = new URL('./vendor/', self.location.href).href;
env.backends.onnx.wasm.numThreads = 1;

let asr = null;
async function load() {
  if (!asr) asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base', { dtype: 'q8', device: 'wasm' });
  return asr;
}

self.onmessage = async (e) => {
  try {
    if (e.data.type === 'warmup') { await load(); self.postMessage({ type: 'ready' }); return; }
    const m = await load();
    const out = await m(e.data.audio, { language: 'portuguese', task: 'transcribe', chunk_length_s: 30 });
    self.postMessage({ type: 'result', text: (out.text || '').trim() });
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};
