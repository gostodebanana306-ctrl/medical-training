/**
 * Cena do paciente no leito (estilo B semi-realista, sobre a interface leve A).
 * O monitor da cena mostra os sinais atuais e o rosto muda com a dor,
 * então a "impressão" do paciente evolui com o caso.
 */
import { estiloPiscar, estiloRespiracao } from './vivo'
import type { Sinais } from '../motor/esquemas'
import { CenaConsultorio } from './CenaConsultorio'
import { CenaUPA } from './CenaUPA'
import { APARECIDA, LOURDES, MARIANA, RAFAEL, SEBASTIANA, type PessoaUPA } from './pessoas'

/** Pacientes desenhados na poltrona (UPA, consultório da UBS) ou recostados na maca (sala vermelha). */
const PESSOAS_POLTRONA: Record<string, { pessoa: PessoaUPA; local: 'upa' | 'ubs' | 'sala-vermelha' }> = {
  'mariana-34': { pessoa: MARIANA, local: 'upa' },
  'aparecida-64': { pessoa: APARECIDA, local: 'upa' },
  'rafael-32': { pessoa: RAFAEL, local: 'upa' },
  'lourdes-68': { pessoa: LOURDES, local: 'ubs' },
  'sebastiana-74': { pessoa: SEBASTIANA, local: 'sala-vermelha' },
}

type Props = {
  avatar: string
  sinais: Sinais
  /** Mostra o traçado contínuo e números no monitor (após a monitorização). */
  monitor: boolean
  descricao: string
  altura?: number
  /** Ocupa 100% da caixa (recortando as bordas) em vez de usar a altura fixa. */
  preencher?: boolean
  /** Consultório: o paciente espera uma resposta (rosto preocupado). */
  preocupado?: boolean
  /** Consultório: PA no visor do aparelho. */
  pa?: string
}

export function CenaPaciente({ avatar, sinais, monitor, descricao, altura = 300, preencher, preocupado, pa }: Props) {
  if (avatar === 'antonio-54') return <CenaConsultorio descricao={descricao} altura={altura} preencher={preencher} preocupado={preocupado} pa={pa} />
  const naPoltrona = PESSOAS_POLTRONA[avatar]
  if (naPoltrona)
    return (
      <CenaUPA
        descricao={descricao}
        sinais={sinais}
        monitor={monitor}
        altura={altura}
        preencher={preencher}
        preocupado={preocupado}
        pessoa={naPoltrona.pessoa}
        local={naPoltrona.local}
      />
    )
  if (avatar !== 'jose-58') return <CenaGenerica descricao={descricao} altura={altura} />
  const dorForte = sinais.dor >= 6
  const sudoreico = sinais.dor >= 5 || sinais.pas < 100
  const palido = sinais.pas < 100 || sinais.dor >= 5
  const largura = (altura * 390) / 372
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
        <linearGradient id="cena-parede" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBE9E6" />
          <stop offset="1" stopColor="#EFD3CE" />
        </linearGradient>
        <radialGradient id="cena-pele" cx=".44" cy=".38" r=".72">
          <stop offset="0" style={{ stopColor: palido ? '#EDD3C0' : '#E9C3A6' }} />
          <stop offset=".7" style={{ stopColor: palido ? '#DDB9A1' : '#D9A988' }} />
          <stop offset="1" style={{ stopColor: palido ? '#C7A089' : '#C08E6F' }} />
        </radialGradient>
        <linearGradient id="cena-camisola" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B7CFE6" />
          <stop offset="1" stopColor="#86A6C6" />
        </linearGradient>
        <linearGradient id="cena-pijama" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1A8C7C" />
          <stop offset="1" stopColor="#0E6B5E" />
        </linearGradient>
      </defs>
      <rect width="390" height="372" fill="url(#cena-parede)" />
      <g transform="translate(0 42)">
        {/* monitor */}
        <rect x="250" y="-16" width="124" height="92" rx="10" fill="#10231F" />
        {monitor ? (
          <>
            <path
              className="traco"
              d="M258 22h8q3-4 6 0h5l2 4 3-28 3 32 2-14q7-6 14 0q4 6 8 7h20q3-4 6 0h5l2 4 3-28 3 32 2-14q7-6 14 0q4 6 8 7h4"
              fill="none"
              stroke="#5EE0B5"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <text x="260" y="60" fill="#5EE0B5" fontFamily="Nunito, sans-serif" fontSize="16" fontWeight="800">
              {sinais.fc}
            </text>
            <text x="300" y="60" fill="#FFC861" fontFamily="Nunito, sans-serif" fontSize="16" fontWeight="800">
              {sinais.pas}/{sinais.pad}
            </text>
          </>
        ) : (
          <text x="312" y="36" textAnchor="middle" fill="#8F9AA0" fontFamily="Nunito, sans-serif" fontSize="12" fontWeight="700">
            desligado
          </text>
        )}
        <path d="M312 76v26" stroke="#8F9AA0" strokeWidth="5" />
        {/* maca e paciente */}
        <path d="M60 330C64 244 92 200 120 176L260 176C288 200 316 244 320 330Z" fill="#FFFFFF" />
        <rect x="116" y="70" width="150" height="96" rx="40" fill="#FFFFFF" />
        <g className="vivo-respira" style={estiloRespiracao(sinais.fr, sinais.fr >= 25)} key={dorForte ? 'dor' : 'calmo'}>
        <path className="vivo-torso" d="M96 330C96 262 132 232 190 226C248 232 284 262 284 330Z" fill="url(#cena-camisola)" />
        <circle cx="140" cy="286" r="3" fill="#6E91B6" />
        <circle cx="232" cy="270" r="3" fill="#6E91B6" />
        <circle cx="250" cy="306" r="3" fill="#6E91B6" />
        <circle cx="170" cy="316" r="3" fill="#6E91B6" />
        <path d="M174 176L174 222Q190 234 206 222L206 176Z" fill="#C9A089" />
        <ellipse cx="146" cy="134" rx="9" ry="15" fill="#D3AA92" />
        <ellipse cx="234" cy="134" rx="9" ry="15" fill="#C9A089" />
        <path d="M146 124C146 84 166 70 190 70C214 70 234 84 234 124C234 160 220 186 190 192C160 186 146 160 146 124Z" fill="url(#cena-pele)" />
        <path d="M147 120c-3-18 3-30 12-34-3 12-3 24-1 36zM233 120c3-18-3-30-12-34 3 12 3 24 1 36z" fill="#B5B2AD" />
        <path d="M164 100q26-8 52 0" fill="none" stroke="#B58A70" strokeWidth="1.5" opacity=".5" />
        {/* sobrancelhas: franzidas com dor */}
        {dorForte ? (
          <path d="M162 112l18 5M218 112l-18 5" stroke="#6B5545" strokeWidth="4.5" strokeLinecap="round" />
        ) : (
          <path d="M162 113q9-3 18 0M200 113q9-3 18 0" fill="none" stroke="#6B5545" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {/* olhos */}
        {dorForte ? (
          <path d="M164 128q8 4 16 0M200 128q8 4 16 0" fill="none" stroke="#3B2C22" strokeWidth="2.8" strokeLinecap="round" />
        ) : (
          <g className="vivo-olhos" style={estiloPiscar('jose')}>
            <ellipse cx="172" cy="127" rx="4" ry="3.4" fill="#3B2C22" />
            <ellipse cx="208" cy="127" rx="4" ry="3.4" fill="#3B2C22" />
          </g>
        )}
        <path d="M190 128c-2 12-6 18-4 22c4 3 8 3 10 0" fill="none" stroke="#A9765C" strokeWidth="2.2" strokeLinecap="round" />
        {/* boca: careta de dor ou neutra */}
        {dorForte ? (
          <path d="M176 168q14-7 28 0" fill="none" stroke="#7A4433" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <path d="M178 166q12 3 24 0" fill="none" stroke="#7A4433" strokeWidth="3" strokeLinecap="round" />
        )}
        <path d="M176 160q-6 4-8 10M204 160q6 4 8 10" fill="none" stroke="#A9765C" strokeWidth="1.6" opacity=".5" />
        {sudoreico && (
          <path
            className="vivo-suor"
            d="M158 86q4 8 0 10q-4-2 0-10zM222 96q4 8 0 10q-4-2 0-10zM214 150q3 6 0 8q-3-2 0-8zM170 144q3 6 0 8q-3-2 0-8z"
            fill="#5BA8E0"
          />
        )}
        {/* mão no peito enquanto a dor é forte */}
        {dorForte ? (
          <>
            <path d="M130 330c4-30 18-50 44-56" fill="none" stroke="#DDB9A1" strokeWidth="20" strokeLinecap="round" />
            <g className={sinais.dor >= 7 ? 'vivo-dor' : undefined}>
              <rect x="166" y="258" width="36" height="28" rx="13" fill="#E3C2AC" />
              <path d="M175 265v14M184 264v16M193 265v14" stroke="#B98A70" strokeWidth="2" strokeLinecap="round" />
            </g>
          </>
        ) : (
          <path d="M110 330c2-18 6-30 14-38" fill="none" stroke="#DDB9A1" strokeWidth="20" strokeLinecap="round" />
        )}
        </g>
        {/* enfermeira */}
        <path d="M0 330V170q0-30 24-38q22 6 24 38v160Z" fill="url(#cena-pijama)" />
        <ellipse cx="24" cy="110" rx="20" ry="24" fill="#8A5B3D" />
        <path d="M4 104q2-24 20-26q18 2 20 26q-8-10-20-10t-20 10z" fill="#2A1D17" />
        <path d="M44 210q30 10 58 30" fill="none" stroke="#0E6B5E" strokeWidth="12" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** Enquanto um personagem não tem ilustração própria. */
function CenaGenerica({ descricao, altura }: { descricao: string; altura: number }) {
  return (
    <svg width={(altura * 390) / 372} height={altura} viewBox="0 0 390 372" role="img" aria-label={descricao} className="cena">
      <rect width="390" height="372" fill="#E6F2EF" />
      <circle cx="195" cy="150" r="60" fill="#CFE3DD" />
      <path d="M95 372c0-80 45-120 100-120s100 40 100 120Z" fill="#CFE3DD" />
    </svg>
  )
}
