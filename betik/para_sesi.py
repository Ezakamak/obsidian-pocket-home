"""src/ses/para_at.mp3 (fırlatma ve havadaki tını) ile para_don.mp3 (masada kenarında dönüp yatma) dosyalarını üretir: python3 betik/para_sesi.py
Kaynaklar FSD50K kümesinden, CC0: 181189 "coin flip" (Raventhornn), 319631 "coin-spin-fall-01" (Vehicle).
Kullanıcı hızı değiştirilmiş kayıtları sentetik buldu: burada yalnız kesme, sönüm ve düzey var. para_dus.mp3 (Joseph Sardin, CC0) önceki kaydın ilk vuruşudur, buradan üretilmez."""
import os, subprocess, tempfile, urllib.request
import numpy as np

KAYNAK = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/dev/'
CIKTI = os.path.join(os.path.dirname(__file__), '..', 'src', 'ses')
SR = 44100


def oku(no, kl):
    f = os.path.join(kl, f'{no}.wav')
    if not os.path.exists(f):
        urllib.request.urlretrieve(f'{KAYNAK}{no}.wav', f)
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'aformat=channel_layouts=mono,aresample=44100,highpass=f=75,highpass=f=75', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(float)


def kes(x, bas, son, giris, cikis):
    x = x[int(bas * SR):int(son * SR)].copy()
    g, c = int(giris * SR), int(cikis * SR)
    x[:g] *= np.linspace(0, 1, g)
    x[-c:] *= np.cos(np.linspace(0, np.pi / 2, c)) ** 2
    return x


def yaz(ad, x, db):
    x = x * 10 ** (db / 20) / abs(x).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '2', '-map_metadata', '-1', os.path.join(CIKTI, ad)], input=x.astype(np.float32).tobytes(), check=True)


if __name__ == '__main__':
    # HAM=klasör verilirse indirilen kayıtlar orada kalır, yeniden indirilmez
    with tempfile.TemporaryDirectory() as gecici:
        kl = os.environ.get('HAM', gecici)
        yaz('para_at.mp3', kes(oku(181189, kl), .09, 1.0, .003, .35), -7)
        # vuruşların anları src/zar3.js içindeki SALIN dizisindedir: kesme yeri değişirse o da değişir
        yaz('para_don.mp3', kes(oku(319631, kl), .07, 1.36, .03, .15), -7)
