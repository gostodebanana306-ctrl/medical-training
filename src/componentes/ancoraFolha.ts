import { createContext } from 'react'

/**
 * Onde as folhas abrem. Sem âncora, a folha sobe por cima da tela (celular).
 * Na tela larga, o atendimento passa a coluna da conversa: a folha abre ali,
 * como painel, e o paciente e o monitor continuam à vista (E5).
 */
export const AncoraFolha = createContext<HTMLElement | null>(null)
