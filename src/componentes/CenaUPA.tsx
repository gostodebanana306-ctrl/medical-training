/**
 * Cena da UPA: Mariana na poltrona da sala de medicação.
 * Com falta de ar ela fica inclinada para a frente, apoiada nos joelhos, com os
 * ombros elevados, o pescoço marcado (musculatura acessória) e a boca aberta;
 * quando melhora, encosta na poltrona e relaxa. O oxímetro no dedo mostra a
 * SpO2 só depois da monitorização.
 */
import type { Sinais } from '../motor/esquemas'

type Props = {
  descricao: string
  sinais: Sinais
  monitor: boolean
  altura?: number
  preencher?: boolean
  preocupado?: boolean
}

/** Falta de ar visível: FR alta ou SpO2 baixa. */
function comDispneia(s: Sinais): boolean {
  return s.fr >= 25 || s.spo2 < 92
}

export function CenaUPA({ descricao, sinais, monitor, altura = 300, preencher, preocupado }: Props) {
  const largura = (altura * 390) / 372
  const dispneia = comDispneia(sinais)
  const grave = sinais.spo2 < 91 || sinais.fr > 30
  const aflita = dispneia || preocupado
  // inclinada para a frente: cabeça mais baixa e um pouco maior (mais perto)
  const cabeca = dispneia ? 'translate(195 150) scale(1.06) translate(-195 -128)' : 'translate(0 0)'
  return (
    <svg
      width={preencher ? '100%' : largura}
      height={preencher ? '100%' : altura}
      viewBox="0 0 390 372"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={descricao}
      className="cena"
    >
      <defs>
        <linearGradient id="upa-parede" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF5E3" />
          <stop offset="1" stopColor="#F3E2C3" />
        </linearGradient>
        <radialGradient id="upa-pele" cx=".44" cy=".38" r=".74">
          <stop offset="0" stopColor={grave ? '#B98A6E' : '#C08A66'} />
          <stop offset=".7" stopColor={grave ? '#A67A60' : '#A9714E'} />
          <stop offset="1" stopColor={grave ? '#8E6852' : '#8C5B3E'} />
        </radialGradient>
        <linearGradient id="upa-blusa" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EE8B78" />
          <stop offset="1" stopColor="#C9604F" />
        </linearGradient>
        <linearGradient id="upa-poltrona" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4F6E8C" />
          <stop offset="1" stopColor="#3A546E" />
        </linearGradient>
      </defs>
      <rect width="390" height="372" fill="url(#upa-parede)" />
      <rect y="300" width="390" height="72" fill="#E6D3B0" />

      {/* régua de gases na parede: oxigênio */}
      <rect x="18" y="40" width="64" height="18" rx="4" fill="#DADFE3" />
      <rect x="30" y="58" width="16" height="30" rx="3" fill="#2E9E6A" />
      <circle cx="38" cy="96" r="11" fill="#FFFFFF" stroke="#9AA7B0" strokeWidth="2" />
      <path d="M38 96v-7" stroke="#2E9E6A" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M38 107q-4 40 12 70" fill="none" stroke="#9FD3C0" strokeWidth="3" opacity=".8" />

      {/* placa da sala */}
      <rect x="290" y="30" width="78" height="44" rx="6" fill="#FFFFFF" stroke="#E7D6B6" />
      <path d="M306 44h10v-8h8v8h10v8h-10v8h-8v-8h-10z" fill="#E25C4A" transform="translate(-4 0) scale(.9) translate(20 4)" />
      <path d="M330 46h28M330 56h20" stroke="#B9A887" strokeWidth="4" strokeLinecap="round" />

      {/* poltrona */}
      <rect x="92" y="138" width="206" height="200" rx="34" fill="url(#upa-poltrona)" />
      <rect x="62" y="250" width="56" height="110" rx="20" fill="#3A546E" />
      <rect x="272" y="250" width="56" height="110" rx="20" fill="#3A546E" />

      {/* pescoço (com musculatura acessória marcada na dispneia), por baixo da gola */}
      <path d={dispneia ? 'M178 180v60h34v-60z' : 'M179 186v58h32v-58z'} fill="#A36D4C" />
      {dispneia && <path d="M183 192l8 32M207 192l-8 32" stroke="#83533A" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />}

      {/* corpo: blusa com decote redondo */}
      {dispneia ? (
        <path d="M70 372C72 290 104 236 166 224Q195 250 224 224C286 236 318 290 320 372Z" fill="url(#upa-blusa)" />
      ) : (
        <path d="M74 372C78 292 112 246 168 236Q195 258 222 236C278 246 312 292 316 372Z" fill="url(#upa-blusa)" />
      )}
      <path d={dispneia ? 'M166 224Q195 250 224 224' : 'M168 236Q195 258 222 236'} fill="none" stroke="#B5503F" strokeWidth="3" />

      <g transform={cabeca}>
        {/* coque e cabelo */}
        <circle cx="195" cy="56" r="22" fill="#2A1C17" />
        <path d="M148 128C144 84 166 62 195 62C224 62 246 84 242 128C236 100 222 84 195 82C168 84 154 100 148 128Z" fill="#2A1C17" />
        {/* orelhas */}
        <ellipse cx="151" cy="130" rx="8" ry="13" fill="#A66F4D" />
        <ellipse cx="239" cy="130" rx="8" ry="13" fill="#9C6646" />
        <circle cx="151" cy="142" r="2.6" fill="#E8C66A" />
        <circle cx="239" cy="142" r="2.6" fill="#E8C66A" />
        {/* rosto */}
        <path d="M153 124C153 92 170 80 195 80C220 80 237 92 237 124C237 162 222 186 195 192C168 186 153 162 153 124Z" fill="url(#upa-pele)" />
        <path d="M156 112c6-18 20-28 39-28" fill="none" stroke="#2A1C17" strokeWidth="6" strokeLinecap="round" />
        {/* sobrancelhas */}
        {aflita ? (
          <path d="M165 110q10-6 19 0M206 110q10-6 19 0" fill="none" stroke="#2A1C17" strokeWidth="4.2" strokeLinecap="round" />
        ) : (
          <path d="M165 110q10-3 19 0M206 110q10-3 19 0" fill="none" stroke="#2A1C17" strokeWidth="4.2" strokeLinecap="round" />
        )}
        {/* olhos */}
        <ellipse cx="175" cy="124" rx="4" ry={aflita ? 4.2 : 3.6} fill="#241913" />
        <ellipse cx="215" cy="124" rx="4" ry={aflita ? 4.2 : 3.6} fill="#241913" />
        <path d="M168 117q7-3 14 0M208 117q7-3 14 0" fill="none" stroke="#241913" strokeWidth="1.6" opacity=".7" />
        {/* nariz */}
        <path d="M195 128c-2 10-7 15-4 19c4 2 9 2 11 0" fill="none" stroke="#7E4E33" strokeWidth="2.1" strokeLinecap="round" />
        {/* boca: aberta na falta de ar */}
        {dispneia ? (
          <ellipse cx="195" cy="166" rx="9" ry={grave ? 8 : 6} fill="#5A2A22" />
        ) : aflita ? (
          <path d="M184 167q11-4 22 0" fill="none" stroke="#7A3A2E" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <path d="M183 164q12 7 24 0" fill="none" stroke="#7A3A2E" strokeWidth="3" strokeLinecap="round" />
        )}
        {grave && <path d="M172 92q2 6 0 10M222 96q2 6 0 10" stroke="#BFE3F2" strokeWidth="3" strokeLinecap="round" />}
      </g>

      {/* braços: apoiada nos joelhos (dispneia) ou mãos no colo */}
      {dispneia ? (
        <>
          <path d="M96 300q-4 40 0 72" fill="none" stroke="url(#upa-blusa)" strokeWidth="32" strokeLinecap="round" />
          <path d="M294 300q4 40 0 72" fill="none" stroke="url(#upa-blusa)" strokeWidth="32" strokeLinecap="round" />
          <path d="M100 330v42M290 330v42" stroke="#A66F4D" strokeWidth="20" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M98 300q-4 34 12 52" fill="none" stroke="url(#upa-blusa)" strokeWidth="32" strokeLinecap="round" />
          <path d="M292 300q4 34-12 52" fill="none" stroke="url(#upa-blusa)" strokeWidth="32" strokeLinecap="round" />
          <path d="M116 352q40 12 70 2M274 352q-40 12-70 2" fill="none" stroke="#A66F4D" strokeWidth="20" strokeLinecap="round" />
        </>
      )}

      {/* oxímetro no dedo */}
      <g transform={dispneia ? 'translate(250 300)' : 'translate(214 316)'}>
        <rect width="46" height="28" rx="7" fill="#F7F9F8" stroke="#C9D6D2" />
        <rect x="5" y="5" width="36" height="18" rx="3" fill="#10231F" />
        <text x="23" y="19" textAnchor="middle" fill="#7CC7FF" fontFamily="Nunito, sans-serif" fontSize="12" fontWeight="800">
          {monitor ? sinais.spo2 : '- -'}
        </text>
      </g>
    </svg>
  )
}
