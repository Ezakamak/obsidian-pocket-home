"""src/ses/para_at.mp3 (tık ve tını) ile para_hava.mp3 (dönerken rüzgâr) dosyalarını üretir: python3 betik/para_sesi.py
Yalnız gerçek kayıt işlenir, ses üretilmez. Kaynaklar CC0, FSD50K veri kümesinden iner. numpy ve ffmpeg ister.
Rüzgâr: ince dalın ve çubuğun savrulmaları, W0 hızında dönen paranın her yarım turuna bir tane gelecek biçimde dizilir;
uygulama kaydı paranın gerçek hızına göre çalar (src/zar3.js)."""
import pathlib, subprocess, tempfile, urllib.request
import numpy as np

SR, W0, N = 44100, 33.5, 15  # örnekleme, kaydın dizildiği açısal hız (rad/sn), yarım tur sayısı
T = np.pi / W0
L = int((T * (N - 1) + .12) * SR)
HEDEF = pathlib.Path(__file__).resolve().parent.parent / 'src/ses'
KAYNAK = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/'
PARA, DAL, CUBUK = 'dev/181189', 'eval/254866', 'eval/181263'


def oku(ad, kl):
    f = pathlib.Path(kl) / (ad.replace('/', '_') + '.wav')
    urllib.request.urlretrieve(KAYNAK + ad + '.wav', f)
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)


def zarf(x, ms):
    k = np.hanning(int(SR * ms / 1000) * 2 + 1)
    return np.sqrt(np.convolve(x * x, k / k.sum(), 'same'))


def bant(x, alt, ust):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(x) * (1 / (1 + (alt / f) ** 6) if alt else 1) * (1 / (1 + (f / ust) ** 8) if ust else 1), len(x))


def hizla(x, h):
    if h > 1:
        x = bant(x, 0, SR / 2 / h * .95)
    return np.interp(np.arange(int(len(x) / h)) * h, np.arange(len(x)), x)


def savrulma(x, h, yari=.092, ara=.25, esik=.18):
    """Kayıttaki her savrulmayı keser, hızlandırır; iç dalgalanmayı bastırır ki tık değil kabaran hava duyulsun."""
    e, d, r = zarf(bant(x, 400, 9000), 18), int(ara * SR), []
    y, n = bant(x, 350, 11000), int(yari * h * SR)
    for i in range(max(d // 2, n), len(e) - n):
        if e[i] == e[max(0, i - d):i + d + 1].max() and e[i] > e.max() * esik:
            s = hizla(y[i - n:i + n], h)
            q = np.linspace(-1, 1, len(s))
            s = s / (zarf(s, 6) + 1e-5) ** .72 * np.cos(np.pi / 2 * np.sign(q) * abs(q) ** np.where(q < 0, .85, 1.05)) ** 1.7
            r.append(s / np.sqrt((s ** 2).mean()))
    return r


def ruzgar(dal, cubuk):
    o, rg = np.zeros(L + SR), np.random.default_rng(7)
    kat = [(l, rg.permutation(len(l)), g) for l, g in ((savrulma(dal, 1.5), 1), (savrulma(cubuk, 1.35), .45))]
    for k in range(N):
        for l, s, g in kat:
            t = l[s[k % len(l)]]
            m = int((k * T + .012) * SR) - len(t) // 2
            a = max(0, -m)
            o[m + a:m + len(t)] += t[a:] * g * (1 if k % 2 else .8)
    t = np.arange(L) / SR
    return bant(o[:L] * (1 - .32 * np.exp(-((t - .42) / .2) ** 2)) * np.clip(t / .01, 0, 1), 300, 0)


def tini(x, hiz=.74):
    x = x[int(.0855 * SR):int(SR)]
    gec = np.clip((np.arange(len(x)) / SR - .012) / .02, 0, 1)
    uzat = lambda y: np.pad(y, (0, L))[:L]
    tik, r = uzat(hizla((bant(x, 250, 16000) * (1 - gec))[:int(.05 * SR)], .85)), uzat(hizla(bant(x, 6200, 16000) * gec, hiz))
    t = np.arange(L) / SR
    r = r / np.sqrt((r[:SR // 2] ** 2).mean()) * (.68 + .32 * np.abs(np.cos(np.pi * t / T)) ** 1.3) * np.clip((1.2 - t) / .25, 0, 1)
    return (tik / np.abs(tik).max() + r * .1)[:int(1.25 * SR)]


def yaz(ad, x, tepe):
    x = (x * tepe / np.abs(x).max()).astype('<f4').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '160k', HEDEF / ad], input=x, check=True)


with tempfile.TemporaryDirectory() as kl:
    yaz('para_hava.mp3', ruzgar(oku(DAL, kl), oku(CUBUK, kl)), .8)
    yaz('para_at.mp3', tini(oku(PARA, kl)), .89)
