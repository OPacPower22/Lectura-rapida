"""Graba la narración de contenido.js con una voz sintética grave (Supertonic 3, voz M2).

Uso: python3 generar.py CARPETA_DEL_MODELO [parte total]
Requiere: node, ffmpeg y `pip install sherpa-onnx numpy`.
La carpeta debe tener duration_predictor.onnx, text_encoder.onnx, vector_estimator.onnx,
vocoder.onnx, tts.json, unicode_indexer.bin y voice.bin.
Cada archivo se llama como la huella de su texto: si un texto cambia, hay que volver a grabar
(solo se graba lo que falta). Mientras tanto, la página usa la voz del dispositivo.
"""
import json, re, subprocess, sys
from pathlib import Path

import numpy as np

AQUI = Path(__file__).parent
CAIDA = 0.88  # baja la voz unos dos semitonos y la hace más pausada

def huella(s):
    h = 0x811C9DC5
    for i in s.encode('utf-16-le'):
        h = ((h ^ i) * 0x01000193) & 0xFFFFFFFF
    return f'{h:08x}'

def textos():
    js = "require(process.argv[1]);console.log(JSON.stringify(Object.values(GRADOS)))"
    grados = json.loads(subprocess.run(['node', '-e', js, str(AQUI.parent / 'contenido.js')], capture_output=True, text=True, check=True).stdout)
    r = []
    for g in grados:
        r += ['\n'.join([p['t'], *p['x'], p['r']]) for p in g['pasos']]
        for q, op, _, ex in g['quiz']:
            r += ['\n'.join([q, *op]), ex]
    r += ['Correcto.', 'No es esa.', 'Para repasar.'] + [f'{i} de 10 respuestas correctas.' for i in range(11)]
    r += ['Diez limpio. Ya puede llamar a la puerta del siguiente grado.', 'Diez limpio. Ha completado la instrucción de los tres grados.', 'Va muy bien, pero necesita las diez. Repase las que falló.', 'Recorra el templo otra vez, sin prisa, y vuelva a intentarlo.']
    return list(dict.fromkeys(r))

NUM = {'0': 'cero', '1': 'una', '2': 'dos', '3': 'tres', '4': 'cuatro', '5': 'cinco', '6': 'seis', '7': 'siete', '8': 'ocho', '9': 'nueve', '10': 'diez', '24': 'veinticuatro', '45': 'cuarenta y cinco'}

def pronunciar(s):
    s = re.sub(r'[«»]', '', s).replace('Hiram II', 'Hiram Segundo')
    s = re.sub(r'\b\d+\b', lambda m: NUM[m[0]], s)
    for l, n in (('J', 'jota'), ('B', 'be'), ('G', 'ge')):
        s = re.sub(rf'\b{l}\b', n, s)
    # el modelo confunde sureste con suroeste y se come «sal»
    s = s.replace('sureste', 'sudeste').replace('suroeste', 'sudoeste').replace('sal y', 'sal, y')
    s = re.sub(r'xc(?=[eiéí])', 'x', s)  # seseo mexicano
    s = re.sub(r's?c(?=[eiéí])|z', 's', s)
    return re.sub(r'C(?=[eiéí])|Z', 'S', s)

def sala(x, sr):
    """Eco leve de recinto, sin restar claridad."""
    n = int(sr * 1.3); az = np.random.default_rng(3)
    ir = az.standard_normal(n) * np.exp(-np.arange(n) / sr * 5.2)
    ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir[: int(sr * 0.022)] = 0; ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n; k = 1 << (m - 1).bit_length()
    return np.pad(x, (0, n)) + 0.16 * np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(ir, k), k)[:m]

def main():
    import sherpa_onnx as so
    d = Path(sys.argv[1]); parte, total = (int(a) for a in sys.argv[2:4]) if len(sys.argv) > 3 else (0, 1)
    f = lambda n: str(d / n)
    voz = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1 if total > 1 else 4, supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=f('duration_predictor.onnx'), text_encoder=f('text_encoder.onnx'), vector_estimator=f('vector_estimator.onnx'),
        vocoder=f('vocoder.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=f('voice.bin')))))
    sr = voz.sample_rate
    for t in textos()[parte::total]:
        destino = AQUI / f'{huella(t)}.mp3'
        if destino.exists():
            continue
        tramos = []
        for parrafo in t.split('\n'):
            for frase in re.split(r'(?<=[.?!:])(?<!Ara:)\s+', parrafo):
                g = so.GenerationConfig(); g.sid = 6; g.speed = 0.95; g.num_steps = 8; g.extra = {'lang': 'es'}
                frase = pronunciar(frase); frase += '' if re.search(r'[.?!:»]$', frase) else '.'
                x = np.array(voz.generate(frase, g).samples); v = np.flatnonzero(np.abs(x) > 0.008)
                x = x[max(0, v[0] - sr // 20): v[-1] + sr // 8]
                tramos += [x, np.zeros(int(sr * 0.42))]
            tramos.append(np.zeros(int(sr * 0.5)))
        x = sala(np.concatenate(tramos[:-2]), sr)
        x = (x / np.abs(x).max() * 0.8).astype('<f4')
        filtro = f'asetrate={int(sr * CAIDA)},aresample={sr},bass=g=2.5:f=130,loudnorm=I=-17:TP=-1.5:LRA=9,aresample=24000'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', filtro, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', str(destino)], input=x.tobytes(), check=True)
        print(destino.name, t.split('\n')[0], flush=True)

if __name__ == '__main__':
    main()
