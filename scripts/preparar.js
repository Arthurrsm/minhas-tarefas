// Prepara os arquivos pesados que não ficam no Git:
//  - copia os binários WASM/JS do reconhecimento de voz para src/vendor
//  - baixa o modelo Whisper (offline) para src/models
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const nm = (...p) => path.join(root, 'node_modules', ...p);

function copy() {
  const out = path.join(root, 'src', 'vendor');
  fs.mkdirSync(out, { recursive: true });
  const files = [
    [nm('@huggingface/transformers/dist/transformers.min.js'), 'transformers.min.js'],
    ...['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.jsep.mjs',
        'ort-wasm-simd-threaded.jsep.wasm', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']
      .map(f => [nm('onnxruntime-web/dist', f), f])
  ];
  for (const [src, name] of files) {
    const dst = path.join(out, name);
    if (!fs.existsSync(dst)) { fs.copyFileSync(src, dst); console.log('copiado', name); }
  }
}

async function model() {
  const base = 'https://huggingface.co/Xenova/whisper-base/resolve/main/';
  const dir = path.join(root, 'src', 'models', 'Xenova', 'whisper-base');
  const files = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'preprocessor_config.json',
    'generation_config.json', 'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
  for (const f of files) {
    const dst = path.join(dir, f);
    if (fs.existsSync(dst) && fs.statSync(dst).size > 0) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    console.log('baixando modelo:', f);
    const r = await fetch(base + f);
    if (!r.ok) throw new Error(`Falha ao baixar ${f}: ${r.status}`);
    fs.writeFileSync(dst, Buffer.from(await r.arrayBuffer()));
  }
}

(async () => { copy(); await model(); })().catch(e => { console.error(e); process.exit(1); });
