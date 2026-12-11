/**
 * Cena do consultório da UBS: Seu Antônio sentado do outro lado da mesa.
 * Mesmo estilo da cena da sala vermelha (B semi-realista sobre interface leve).
 * O rosto fica preocupado quando ele espera uma resposta do médico.
 */
import { estiloPiscar, estiloRespiracao } from './vivo'

type Props = {
  descricao: string
  altura?: number
  preencher?: boolean
  /** Ele fez uma pergunta e espera a resposta. */
  preocupado?: boolean
  /** Última PA medida, para o visor do aparelho na mesa. */
  pa?: string
}

export function CenaConsultorio({ descricao, altura = 300, preencher, preocupado, pa }: Props) {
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
        <linearGradient id="cons-parede" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EAF4F0" />
          <stop offset="1" stopColor="#D5E8E1" />
        </linearGradient>
        <radialGradient id="cons-pele" cx=".44" cy=".38" r=".74">
          <stop offset="0" stopColor="#D9A47E" />
          <stop offset=".7" stopColor="#C58B65" />
          <stop offset="1" stopColor="#A87150" />
        </radialGradient>
        <linearGradient id="cons-camisa" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B8CC4" />
          <stop offset="1" stopColor="#3A6497" />
        </linearGradient>
        <linearGradient id="cons-mesa" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8B58C" />
          <stop offset="1" stopColor="#B98F63" />
        </linearGradient>
      </defs>
      <rect width="390" height="372" fill="url(#cons-parede)" />

      {/* janela */}
      <rect x="22" y="28" width="98" height="82" rx="6" fill="#FFFFFF" />
      <rect x="28" y="34" width="86" height="70" rx="3" fill="#BFE0F2" />
      <path d="M28 82q22-14 44-4t42-6v32H28Z" fill="#9CCB9A" />
      <path d="M71 34v70M28 69h86" stroke="#FFFFFF" strokeWidth="4" />

      {/* cartaz da UBS */}
      <rect x="282" y="30" width="80" height="100" rx="6" fill="#FFFFFF" stroke="#CFE3DD" />
      <path d="M322 74c-10-9-20-4-20 5 0 10 20 20 20 20s20-10 20-20c0-9-10-14-20-5z" fill="#E25C4A" />
      <path d="M296 46h52M296 54h36M296 110h52M296 118h40" stroke="#9AB8AF" strokeWidth="4" strokeLinecap="round" />

      {/* encosto da cadeira */}
      <rect x="112" y="150" width="166" height="150" rx="26" fill="#2F4A44" />

      {/* corpo: respira calmo (consulta ambulatorial) */}
      <g className="vivo-respira" style={estiloRespiracao(16, false)}>
      <path className="vivo-torso" d="M66 372C68 282 108 236 195 226C282 236 322 282 324 372Z" fill="url(#cons-camisa)" />
      <path d="M124 344q71 28 142 0" fill="none" stroke="#2D5582" strokeWidth="3" opacity=".45" />
      <path d="M195 250v100" stroke="#2D5582" strokeWidth="2.5" />
      <circle cx="195" cy="268" r="2.6" fill="#E8EEF6" />
      <circle cx="195" cy="292" r="2.6" fill="#E8EEF6" />
      <circle cx="195" cy="316" r="2.6" fill="#E8EEF6" />
      <rect x="222" y="266" width="34" height="28" rx="3" fill="none" stroke="#2D5582" strokeWidth="2.5" />
      <path d="M232 260v14" stroke="#F2F4F7" strokeWidth="3" strokeLinecap="round" />
      {/* gola */}
      <path d="M168 226l27 26-8-30zM222 226l-27 26 8-30z" fill="#7AA6D8" />

      {/* pescoço */}
      <path d="M177 186v32q18 10 36 0v-32z" fill="#B97E5A" />

      {/* orelhas */}
      <ellipse cx="149" cy="132" rx="9" ry="15" fill="#BE8460" />
      <ellipse cx="241" cy="132" rx="9" ry="15" fill="#B47A57" />
      {/* rosto */}
      <path d="M150 124C150 84 170 66 195 66C220 66 240 84 240 124C240 164 224 190 195 196C166 190 150 164 150 124Z" fill="url(#cons-pele)" />
      {/* cabelo grisalho nas laterais, calvície no topo */}
      <path d="M151 122c-4-24 4-42 18-50-4 16-6 30-3 48zM239 122c4-24-4-42-18-50 4 16 6 30 3 48z" fill="#8E8A86" />
      <path d="M170 74q25-12 50 0" fill="none" stroke="#9C9893" strokeWidth="3" opacity=".7" />

      {/* sobrancelhas */}
      {preocupado ? (
        <path d="M163 110q10-6 20 0M207 110q10-6 20 0" fill="none" stroke="#4E4038" strokeWidth="5" strokeLinecap="round" />
      ) : (
        <path d="M163 110q10-3 20 0M207 110q10-3 20 0" fill="none" stroke="#4E4038" strokeWidth="5" strokeLinecap="round" />
      )}
      {preocupado && <path d="M188 104l4 4M202 104l-4 4" stroke="#9C6A4E" strokeWidth="1.6" strokeLinecap="round" />}
      {/* olhos */}
      <g className="vivo-olhos" style={estiloPiscar('antonio')}>
        <ellipse cx="174" cy="125" rx="4" ry="3.6" fill="#2E241D" />
        <ellipse cx="216" cy="125" rx="4" ry="3.6" fill="#2E241D" />
      </g>
      <path d="M166 133q8 3 16 0M208 133q8 3 16 0" fill="none" stroke="#A06B4C" strokeWidth="1.4" opacity=".6" />
      {/* nariz */}
      <path d="M195 126c-2 12-8 18-5 23c5 3 11 3 13 0" fill="none" stroke="#99644A" strokeWidth="2.2" strokeLinecap="round" />
      {/* bigode */}
      <path d="M175 160q20-10 40 0q-6 7-20 5q-14 2-20-5z" fill="#5E5048" />
      {/* boca */}
      {preocupado ? (
        <path d="M183 174q12-4 24 0" fill="none" stroke="#7A4433" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M182 171q13 6 26 0" fill="none" stroke="#7A4433" strokeWidth="3" strokeLinecap="round" />
      )}

      </g>

      {/* braços sobre a mesa (manga curta de uniforme) */}
      <path d="M96 300q-6 26 6 40" fill="none" stroke="url(#cons-camisa)" strokeWidth="34" strokeLinecap="round" />
      <path d="M294 300q6 26-6 40" fill="none" stroke="url(#cons-camisa)" strokeWidth="34" strokeLinecap="round" />
      <path d="M108 336q30 4 52-2" fill="none" stroke="#BE8460" strokeWidth="22" strokeLinecap="round" />
      <path d="M282 336q-30 4-52-2" fill="none" stroke="#B47A57" strokeWidth="22" strokeLinecap="round" />

      {/* mesa */}
      <rect x="0" y="330" width="390" height="42" fill="url(#cons-mesa)" />
      <rect x="0" y="330" width="390" height="6" fill="#E6C9A4" />
      {/* papéis e aparelho de pressão */}
      <rect x="22" y="316" width="70" height="22" rx="2" fill="#FFFFFF" transform="rotate(-4 57 327)" />
      <path d="M30 324h44M30 330h30" stroke="#C9D6D2" strokeWidth="2.5" transform="rotate(-4 57 327)" />
      <rect x="300" y="300" width="68" height="38" rx="7" fill="#F7F9F8" stroke="#C9D6D2" />
      <rect x="307" y="306" width="54" height="18" rx="3" fill="#DCEBE5" />
      <text x="334" y="320" textAnchor="middle" fill="#1C4E45" fontFamily="Nunito, sans-serif" fontSize="12" fontWeight="800">
        {pa ?? '- - -'}
      </text>
      <path d="M300 320q-24 4-30 16" fill="none" stroke="#3B3F45" strokeWidth="3" />
    </svg>
  )
}
