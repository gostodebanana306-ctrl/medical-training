/**
 * Cena da UPA: a paciente na poltrona da sala de medicação.
 * Com falta de ar ela fica inclinada para a frente, apoiada nos joelhos, com os
 * ombros elevados, o pescoço marcado (musculatura acessória) e a boca aberta;
 * quando melhora, encosta na poltrona e relaxa. Com dor no peito, leva a mão ao
 * esterno e sua. O oxímetro no dedo mostra a SpO2 só depois da monitorização.
 * A mesma cena serve a várias personagens: pele, cabelo, roupa e detalhes vêm de `PessoaUPA`.
 */
import type { Sinais } from '../motor/esquemas'
import { MARIANA, type PessoaUPA } from './pessoas'
import { estiloPiscar, estiloRespiracao } from './vivo'

type Props = {
  descricao: string
  sinais: Sinais
  monitor: boolean
  altura?: number
  preencher?: boolean
  preocupado?: boolean
  pessoa?: PessoaUPA
  /** UPA (régua de oxigênio e oxímetro), consultório da UBS (janela e cartaz) ou sala vermelha (maca com grades). */
  local?: 'upa' | 'ubs' | 'sala-vermelha'
}

/** Falta de ar visível: FR alta ou SpO2 baixa. */
function comDispneia(s: Sinais): boolean {
  return s.fr >= 25 || s.spo2 < 92
}

export function CenaUPA({ descricao, sinais, monitor, altura = 300, preencher, preocupado, pessoa = MARIANA, local = 'upa' }: Props) {
  const largura = (altura * 390) / 372
  const p = pessoa
  const g = (nome: string) => `upa-${p.id}-${nome}`
  const maca = local === 'sala-vermelha'
  // na maca da sala vermelha o paciente fica recostado: sem a postura de apoio para a frente
  const dispneia = !maca && comDispneia(sinais)
  const grave = sinais.spo2 < 91 || sinais.fr > 30 || sinais.pas < 90
  // dor no peito: mão no esterno e suor (só sem falta de ar, que tem a própria postura)
  const comDor = !dispneia && sinais.dor >= 4
  const dorNoPeito = comDor && (p.dor ?? 'peito') === 'peito'
  const dorNaBarriga = comDor && p.dor === 'barriga'
  // rosto corado da febre (no choque, a palidez vence)
  const febril = sinais.temp >= 38 && !grave
  const sonolenta = sinais.glasgow < 15
  const suando = grave || dorNoPeito
  const aflita = dispneia || preocupado || comDor
  const sobrancelha = p.sobrancelha ?? (p.penteado === 'coque' ? p.cabelo : '#8F8780')
  const pele = grave ? p.palida : p.pele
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
        <linearGradient id={g('parede')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={maca ? '#F4F7F8' : '#FFF5E3'} />
          <stop offset="1" stopColor={maca ? '#E2E8EB' : '#F3E2C3'} />
        </linearGradient>
        <radialGradient id={g('pele')} cx=".44" cy=".38" r=".74">
          <stop offset="0" style={{ stopColor: pele[0] }} />
          <stop offset=".7" style={{ stopColor: pele[1] }} />
          <stop offset="1" style={{ stopColor: pele[2] }} />
        </radialGradient>
        <linearGradient id={g('blusa')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.blusa[0]} />
          <stop offset="1" stopColor={p.blusa[1]} />
        </linearGradient>
        <linearGradient id={g('poltrona')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={maca ? '#DCE3E8' : '#4F6E8C'} />
          <stop offset="1" stopColor={maca ? '#C3CDD4' : '#3A546E'} />
        </linearGradient>
      </defs>
      <rect width="390" height="372" fill={`url(#${g('parede')})`} />
      <rect y="300" width="390" height="72" fill={maca ? '#CFD6DB' : '#E6D3B0'} />

      {maca ? (
        <>
          {/* sala vermelha: faixa vermelha, régua de gases (oxigênio e vácuo) e placa */}
          <rect y="124" width="390" height="10" fill="#D9534F" opacity=".85" />
          <rect x="18" y="40" width="80" height="18" rx="4" fill="#DADFE3" />
          <rect x="28" y="58" width="16" height="30" rx="3" fill="#2E9E6A" />
          <rect x="62" y="58" width="16" height="30" rx="3" fill="#E0B341" />
          <circle cx="36" cy="96" r="10" fill="#FFFFFF" stroke="#9AA7B0" strokeWidth="2" />
          <path d="M36 106q-4 40 14 72" fill="none" stroke="#9FD3C0" strokeWidth="3" opacity=".8" />
          <rect x="282" y="30" width="90" height="40" rx="6" fill="#D9534F" />
          <text x="327" y="47" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF" fontFamily="system-ui, sans-serif">SALA</text>
          <text x="327" y="61" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF" fontFamily="system-ui, sans-serif">VERMELHA</text>
        </>
      ) : local === 'upa' ? (
        <>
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
        </>
      ) : (
        <>
          {/* UBS: janela e cartaz contra o mosquito */}
          <rect x="18" y="34" width="72" height="84" rx="6" fill="#CFE8F2" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M54 36v80M20 76h68" stroke="#FFFFFF" strokeWidth="4" />
          <rect x="296" y="26" width="72" height="92" rx="5" fill="#FFFFFF" stroke="#E7D6B6" />
          <rect x="304" y="34" width="56" height="16" rx="3" fill="#2E9E6A" />
          <g transform="translate(332 76)" stroke="#3B3B3B" strokeWidth="2" strokeLinecap="round" fill="none">
            <ellipse cx="0" cy="0" rx="10" ry="4" fill="#3B3B3B" />
            <path d="M-4 -2l-8 -10M4 -2l8 -10M-6 3l-8 8M6 3l8 8M0 4v10" />
            <path d="M-20 -20l40 40" stroke="#E25C4A" strokeWidth="3" />
          </g>
          <path d="M306 104h52M306 111h36" stroke="#B9A887" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {maca ? (
        <>
          {/* maca recostada: cabeceira, travesseiro e grades */}
          <rect x="96" y="132" width="198" height="210" rx="22" fill={`url(#${g('poltrona')})`} />
          <ellipse cx="195" cy="168" rx="84" ry="34" fill="#FFFFFF" />
          <path d="M60 250h40M60 280h40M60 310h40M290 250h40M290 280h40M290 310h40" stroke="#9AA7B0" strokeWidth="5" strokeLinecap="round" />
          <path d="M62 240v100M328 240v100" stroke="#8796A0" strokeWidth="6" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* poltrona */}
          <rect x="92" y="138" width="206" height="200" rx="34" fill={`url(#${g('poltrona')})`} />
          <rect x="62" y="250" width="56" height="110" rx="20" fill="#3A546E" />
          <rect x="272" y="250" width="56" height="110" rx="20" fill="#3A546E" />
        </>
      )}

      {/* paciente vivo: o corpo respira no ritmo da FR; ao mudar de postura, assenta suavemente */}
      <g className="vivo-respira" style={estiloRespiracao(sinais.fr, dispneia)} key={`${dispneia}-${dorNoPeito}-${dorNaBarriga}`}>
      {/* pescoço (com musculatura acessória marcada na dispneia), por baixo da gola */}
      <path d={dispneia ? 'M178 180v60h34v-60z' : 'M179 186v58h32v-58z'} fill={p.sombra} />
      {dispneia && <path d="M183 192l8 32M207 192l-8 32" stroke="#83533A" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />}

      {/* corpo: blusa com decote redondo */}
      {dispneia ? (
        <path className="vivo-torso" d="M70 372C72 290 104 236 166 224Q195 250 224 224C286 236 318 290 320 372Z" fill={`url(#${g('blusa')})`} />
      ) : (
        <path className="vivo-torso" d="M74 372C78 292 112 246 168 236Q195 258 222 236C278 246 312 292 316 372Z" fill={`url(#${g('blusa')})`} />
      )}
      <path d={dispneia ? 'M166 224Q195 250 224 224' : 'M168 236Q195 258 222 236'} fill="none" stroke={p.gola} strokeWidth="3" />

      <g transform={cabeca}>
        {/* cabelo: coque, ou curto e armado */}
        {p.penteado === 'coque' ? (
          <>
            <circle cx="195" cy="56" r="22" fill={p.cabelo} />
            <path d="M148 128C144 84 166 62 195 62C224 62 246 84 242 128C236 100 222 84 195 82C168 84 154 100 148 128Z" fill={p.cabelo} />
          </>
        ) : (
          <g fill={p.cabelo} stroke={p.cabeloTraco ?? '#A9A49D'} strokeWidth="1.5">
            <circle cx="160" cy="92" r="18" />
            <circle cx="230" cy="92" r="18" />
            <circle cx="176" cy="74" r="20" />
            <circle cx="214" cy="74" r="20" />
            <circle cx="195" cy="68" r="21" />
            <path d="M144 134C138 96 160 76 195 76C230 76 252 96 246 134C240 108 224 94 195 92C166 94 150 108 144 134Z" />
          </g>
        )}
        {/* orelhas */}
        <ellipse cx="151" cy="130" rx="8" ry="13" fill={p.orelha[0]} />
        <ellipse cx="239" cy="130" rx="8" ry="13" fill={p.orelha[1]} />
        {p.brinco && (
          <>
            <circle cx="151" cy="142" r="2.6" fill={p.brinco} />
            <circle cx="239" cy="142" r="2.6" fill={p.brinco} />
          </>
        )}
        {/* rosto */}
        <path d="M153 124C153 92 170 80 195 80C220 80 237 92 237 124C237 162 222 186 195 192C168 186 153 162 153 124Z" fill={`url(#${g('pele')})`} />
        {p.penteado === 'coque' ? (
          <path d="M156 112c6-18 20-28 39-28" fill="none" stroke={p.cabelo} strokeWidth="6" strokeLinecap="round" />
        ) : (
          <path d="M156 108c4-14 18-22 32-22c-2 8-14 14-32 22zM234 108c-4-14-18-22-32-22c2 8 14 14 32 22z" fill={p.cabelo} />
        )}
        {/* sobrancelhas */}
        {aflita ? (
          <path d="M165 110q10-6 19 0M206 110q10-6 19 0" fill="none" stroke={sobrancelha} strokeWidth="4.2" strokeLinecap="round" />
        ) : (
          <path d="M165 110q10-3 19 0M206 110q10-3 19 0" fill="none" stroke={sobrancelha} strokeWidth="4.2" strokeLinecap="round" />
        )}
        {p.barba && (
          <path d="M158 146C162 174 178 190 195 192C212 190 228 174 232 146C226 168 212 180 195 180C178 180 164 168 158 146Z" fill="#2B211C" opacity=".22" />
        )}
        {febril && (
          <>
            <ellipse cx="168" cy="146" rx="10" ry="6" fill="#E0574A" opacity=".28" />
            <ellipse cx="222" cy="146" rx="10" ry="6" fill="#E0574A" opacity=".28" />
          </>
        )}
        {p.rugas && (
          <path d="M180 98q15-4 30 0M171 146q-5 9 1 17M219 146q5 9-1 17M162 128q-3 3-6 2M228 128q3 3 6 2" fill="none" stroke="#9A6A4C" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
        )}
        {/* olhos */}
        <g className={sonolenta ? undefined : 'vivo-olhos'} style={sonolenta ? undefined : estiloPiscar(p.id)}>
          <ellipse cx="175" cy="124" rx="4" ry={aflita ? 4.2 : 3.6} fill="#241913" />
          <ellipse cx="215" cy="124" rx="4" ry={aflita ? 4.2 : 3.6} fill="#241913" />
        </g>
        <path d="M168 117q7-3 14 0M208 117q7-3 14 0" fill="none" stroke="#241913" strokeWidth="1.6" opacity=".7" />
        {sonolenta && (
          // pálpebras pesadas: olhos semicerrados na confusão ou sonolência
          <path d="M169 118h12v6q-6 2-12 0zM209 118h12v6q-6 2-12 0z" fill={pele[1]} stroke="#241913" strokeWidth="1.4" strokeLinejoin="round" />
        )}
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
        {p.oculos && (
          <g fill="none" stroke="#6B4E3D" strokeWidth="2.4">
            <rect x="161" y="114" width="28" height="21" rx="8" />
            <rect x="201" y="114" width="28" height="21" rx="8" />
            <path d="M189 122q6-4 12 0M161 120l-9 4M229 120l9 4" strokeLinecap="round" />
          </g>
        )}
        {suando && (
          <path
            className="vivo-suor"
            d={p.penteado === 'coque' ? 'M172 92q2 6 0 10M222 96q2 6 0 10M158 140q2 5 0 8' : 'M195 95q2 5 0 8M159 140q2 5 0 8M231 138q2 5 0 8'}
            stroke="#BFE3F2"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* braços: apoiada nos joelhos (dispneia), mão no peito (dor) ou mãos no colo */}
      {dorNoPeito ? (
        <>
          <path d="M98 300q-2 -34 40 -44q22 -4 40 4" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <g className={sinais.dor >= 7 ? 'vivo-dor' : undefined}>
            <ellipse cx="190" cy="266" rx="17" ry="14" fill={p.orelha[0]} />
            <path d="M180 258q10 -4 20 2M180 266q10 -4 20 2" fill="none" stroke={p.sombra} strokeWidth="1.8" strokeLinecap="round" />
          </g>
          <path d="M292 300q4 34-12 52" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <path d="M274 352q-40 12-70 2" fill="none" stroke={p.orelha[0]} strokeWidth="20" strokeLinecap="round" />
        </>
      ) : dorNaBarriga ? (
        <>
          <path d="M98 300q4 30 50 30q20 0 32 -6" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <ellipse cx="196" cy="322" rx="18" ry="13" fill={p.orelha[0]} />
          <path d="M184 316q12 -4 24 2M184 324q12 -4 24 2" fill="none" stroke={p.sombra} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M292 300q4 34-12 52" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <path d="M274 352q-40 12-70 2" fill="none" stroke={p.orelha[0]} strokeWidth="20" strokeLinecap="round" />
        </>
      ) : dispneia ? (
        <>
          <path d="M96 300q-4 40 0 72" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <path d="M294 300q4 40 0 72" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <path d="M100 330v42M290 330v42" stroke={p.orelha[0]} strokeWidth="20" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M98 300q-4 34 12 52" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <path d="M292 300q4 34-12 52" fill="none" stroke={`url(#${g('blusa')})`} strokeWidth="32" strokeLinecap="round" />
          <path d="M116 352q40 12 70 2M274 352q-40 12-70 2" fill="none" stroke={p.orelha[0]} strokeWidth="20" strokeLinecap="round" />
        </>
      )}

      {/* oxímetro no dedo (UPA e sala vermelha) */}
      {local !== 'ubs' && (
      <g transform={dispneia ? 'translate(250 300)' : dorNaBarriga ? 'translate(240 334)' : 'translate(214 316)'}>
        <rect width="46" height="28" rx="7" fill="#F7F9F8" stroke="#C9D6D2" />
        <rect x="5" y="5" width="36" height="18" rx="3" fill="#10231F" />
        <text x="23" y="19" textAnchor="middle" fill="#7CC7FF" fontFamily="Nunito, sans-serif" fontSize="12" fontWeight="800">
          {monitor ? sinais.spo2 : '- -'}
        </text>
      </g>
      )}
      </g>
    </svg>
  )
}
