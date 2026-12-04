// cores de pincel de quadro branco; verde e vermelho ficam reservados para o resultado
export const LANE_COLORS = ['#1d5fc4', '#c2540a', '#7a3fb5', '#0a7e8c'] as const

// shortcut: só 4 cores, a 5ª cópia repete a primeira; o id da cópia desfaz a dúvida
export const laneColor = (lane: number) => LANE_COLORS[lane % LANE_COLORS.length]!
