import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { getProfileImageByPosition } from "../lib/playerImages"


const getCardGradient = (overall) => {
  if (overall >= 90) return 'from-yellow-400 via-yellow-500 to-yellow-600' // Dourado
  if (overall >= 85) return 'from-purple-400 via-purple-500 to-purple-600' // Roxo
  if (overall >= 80) return 'from-blue-400 via-blue-500 to-blue-600' // Azul
  if (overall >= 75) return 'from-green-400 via-green-500 to-green-600' // Verde
  return 'from-gray-400 via-gray-500 to-gray-600' // Cinza
}

const getPositionColor = (position) => {
  const colors = {
    'Goleiro': 'text-yellow-300',
    'Zagueiro': 'text-red-300',
    'Lateral': 'text-blue-300',
    'Volante': 'text-green-300',
    'Meia': 'text-purple-300',
    'Atacante': 'text-orange-300'
  }
  return colors[position] || 'text-gray-300'
}

export default function PlayerCard({ player, showStats = true, size = 'normal' }) {
  // Tamanhos das cartas no formato FIFA (vertical/retangular)
  const cardSizes = {
    small: 'w-28 h-40',
    normal: 'w-36 h-52',
    large: 'w-44 h-64'
  }
  
  const avatarSizes = {
    small: 'w-12 h-12',
    normal: 'w-16 h-16',
    large: 'w-20 h-20'
  }
  
  const textSizes = {
    small: 'text-xs',
    normal: 'text-sm',
    large: 'text-base'
  }

  const cardSize = cardSizes[size]
  const avatarSize = avatarSizes[size]
  const textSize = textSizes[size]
  
  // Calcular overall baseado nas estatísticas
  const calculateOverall = () => {
    if (!player.stats) return 75
    const { goals = 0, assists = 0, saves = 0, rating = 35 } = player.stats
    const gamesPlayed = player.stats.gamesPlayed || 1
    
    const avgGoals = goals / gamesPlayed
    const avgAssists = assists / gamesPlayed
    const avgSaves = saves / gamesPlayed
    const avgRating = rating / gamesPlayed
    
    // Fórmula para calcular overall
    let overall = 70
    overall += avgGoals * 5
    overall += avgAssists * 3
    overall += avgSaves * 2
    overall += (avgRating - 5) * 4
    
    return Math.min(99, Math.max(50, Math.round(overall)))
  }

  const overall = calculateOverall()
  const gradientClass = getCardGradient(overall)
  const positionColorClass = getPositionColor(player.position)

  return (
    <div className={`${cardSize} relative`}>
      {/* Carta FIFA com formato vertical */}
      <div className="w-full h-full relative overflow-hidden rounded-lg shadow-2xl">
        {/* Fundo gradiente da carta */}
        <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} opacity-95`} />
        
        {/* Padrão geométrico de fundo estilo FIFA */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-20 h-20 bg-white/20 rounded-full -translate-y-4 translate-x-4" />
          <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/20 rounded-full translate-y-4 -translate-x-4" />
          <div className="absolute top-1/2 left-1/2 w-12 h-12 border-2 border-white/30 rotate-45 transform -translate-x-6 -translate-y-6" />
        </div>

        {/* Bordas estilo FIFA */}
        <div className="absolute inset-0 border-2 border-white/40 rounded-lg" />
        <div className="absolute inset-1 border border-white/20 rounded-md" />

        {/* Conteúdo da carta */}
        <div className="relative z-10 p-3 h-full flex flex-col text-white">
          {/* Header com Overall e Posição */}
          <div className="flex justify-between items-start mb-2">
            <div className="text-center">
              <div className={`${size === 'small' ? 'text-xl' : size === 'large' ? 'text-3xl' : 'text-2xl'} font-bold text-white drop-shadow-lg`}>
                {overall}
              </div>
              <div className={`${size === 'small' ? 'text-xs' : 'text-sm'} font-semibold ${positionColorClass} drop-shadow-md`}>
                {player.position.substring(0, 3).toUpperCase()}
              </div>
            </div>
            
            {/* Ícone do clube/time */}
            <div className={`${size === 'small' ? 'w-6 h-6' : 'w-8 h-8'} bg-white/20 rounded-full flex items-center justify-center border border-white/30`}>
              <span className={`${size === 'small' ? 'text-xs' : 'text-sm'} font-bold`}>⚽</span>
            </div>
          </div>

          {/* Foto do jogador */}
          <div className="flex-1 flex items-center justify-center mb-2">
            <div className="relative">
              <Avatar className={`${avatarSize} border-2 border-white/50 shadow-lg`}>
                <AvatarImage 
                  src={player.profileImageUrl || getProfileImageByPosition(player.position)} 
                  alt={player.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gray-800">
                  <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                </AvatarFallback>
              </Avatar>
              {/* Efeito de brilho na foto */}
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent rounded-full" />
            </div>
          </div>

          {/* Nome do jogador */}
          <div className="text-center mb-2">
            <div className={`${size === 'small' ? 'text-xs' : 'text-sm'} font-bold text-white drop-shadow-md leading-tight`}>
              {player.name.split(' ').slice(0, 2).join(' ')}
            </div>
            {player.age && (
              <div className="text-xs text-white/80">
                {player.age} anos
              </div>
            )}
          </div>

          {/* Estatísticas no formato FIFA */}
          {showStats && player.stats && (
            <div className="bg-black/40 rounded p-2 text-xs mt-auto">
              <div className="grid grid-cols-2 gap-1">
                <div className="flex justify-between">
                  <span className="text-yellow-200">GOL</span>
                  <span className="font-bold text-white">
                    {Math.round((player.stats.goals || 0) / Math.max(player.stats.gamesPlayed || 1, 1) * 10)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-200">ASS</span>
                  <span className="font-bold text-white">
                    {Math.round((player.stats.assists || 0) / Math.max(player.stats.gamesPlayed || 1, 1) * 10)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-200">DEF</span>
                  <span className="font-bold text-white">
                    {Math.round((player.stats.saves || 0) / Math.max(player.stats.gamesPlayed || 1, 1) * 10)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-200">NOT</span>
                  <span className="font-bold text-white">
                    {Math.round((player.stats.rating || 35) / Math.max(player.stats.gamesPlayed || 1, 1))}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Rodapé com detalhes */}
          <div className="mt-1 pt-1">
            <div className="flex items-center justify-center gap-1">
              <div className="w-3 h-2 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-sm flex items-center justify-center">
                <span className="text-black text-xs font-bold">★</span>
              </div>
              <span className="text-xs text-white/80 font-medium">
                {player.stats?.gamesPlayed || 0}J
              </span>
            </div>
          </div>
        </div>

        {/* Efeito de brilho premium */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
      </div>
    </div>
  )
}

