"""Uso: python3 ptbxl-para-json.py <pasta> <id> <destino.json>

Converte um registro PTB-XL (500 Hz, WFDB formato 16) no JSON do app:
linha de base removida (mediana móvel 200 ms + 600 ms), passa-baixa leve (média móvel de 5 amostras),
reamostrado a 250 Hz, valores inteiros em microvolts."""
import struct, sys, json
d, ecg_id, destino = sys.argv[1], sys.argv[2], sys.argv[3]
L = ['I','II','III','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6']
raw = open(f'{d}/{ecg_id}_hr.dat','rb').read(); n = len(raw)//24
v = struct.unpack(f'<{n*12}h', raw)
sig = [[v[i*12+k] for i in range(n)] for k in range(12)]
def mediana_movel(x, w):
    h = w//2; out = []
    for i in range(len(x)):
        seg = sorted(x[max(0,i-h):i+h+1]); out.append(seg[len(seg)//2])
    return out
def media_movel(x, w):
    h = w//2; return [sum(x[max(0,i-h):i+h+1])/len(x[max(0,i-h):i+h+1]) for i in range(len(x))]
derivacoes = {}
for k in range(12):
    x = sig[k]
    base = mediana_movel(mediana_movel(x, 101), 301)
    y = media_movel([a-b for a,b in zip(x, base)], 5)
    derivacoes[L[k]] = [round(y[i]) for i in range(0, n, 2)]
json.dump({ 'hz': 250, 'unidade': 'uV', 'derivacoes': derivacoes }, open(destino, 'w'), separators=(',', ':'))
print(destino, sum(len(a) for a in derivacoes.values()), 'amostras')
