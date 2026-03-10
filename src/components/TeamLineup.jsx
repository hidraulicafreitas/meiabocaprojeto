import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Users, Crown, Trophy, RotateCcw, CheckCircle, Shuffle } from 'lucide-react'
import { lineupService } from '../lib/firestoreService'
import { getProfileImageByPosition } from "../lib/playerImages"

export default function TeamLineup({ 
  players = [], 
  currentUser,
  onSaveLineup,
  onStartMatch,
  currentMatchList = null,
  matchSettings = {}
}) {
  const [lineupState, setLineupState] = useState({
    brazukasTeam: [],
    hermanosTeam: [],
    availablePlayers: [],
    currentTurn: 'brazukas', // 'brazukas' ou 'hermanos'
    isComplete: false,
    captains: {
      brazukas: null,
      hermanos: null
    },
    firstToChoose: 'brazukas', // Controla quem escolhe primeiro na próxima escalação
    isInitialized: false
  })

  // Estado do chat
  const [showCaptainSelection, setShowCaptainSelection] = useState(false)

  const isCurrentUserCaptain = () => {
    return currentUser?.id === matchSettings?.captain1 || currentUser?.id === matchSettings?.captain2
  }

  // Verificar se é o turno do usuário atual
  const isCurrentUserTurn = () => {
    if (!isCurrentUserCaptain()) return false
    
    // Determinar qual time o usuário atual comanda
    const userTeam = currentUser?.id === matchSettings?.captain1 ? 'brazukas' : 'hermanos'
    return lineupState.currentTurn === userTeam
  }

  // Inicializar escalação com capitães nos times corretos
  useEffect(() => {
    if (currentMatchList?.players && matchSettings && !lineupState.isInitialized) {
      const captain1 = players.find(p => p.id === matchSettings.captain1)
      const captain2 = players.find(p => p.id === matchSettings.captain2)
      
      // Verificar se os capitães estão na lista principal
      const captain1InMainList = currentMatchList.players.some(p => p.id === matchSettings.captain1 && !p.isWaitingList)
      const captain2InMainList = currentMatchList.players.some(p => p.id === matchSettings.captain2 && !p.isWaitingList)
      
      const mainPlayers = currentMatchList.players
        .filter(p => !p.isWaitingList && p.id !== matchSettings.captain1 && p.id !== matchSettings.captain2)
        .map(player => ({
          ...player,
          displayName: player.isGuest ? player.name : player.name,
          isGuest: player.isGuest || false,
          invitedBy: player.invitedBy || null,
          originalName: player.originalName || player.name,
          rating: player.rating || 5
        }))

      const firstCaptainTeam = matchSettings.firstPickCaptainId === matchSettings.captain1 ? 'brazukas' : 'hermanos'

      setLineupState(prev => ({
        ...prev,
        // Se o capitão não estiver na lista principal, o time inicia vazio
        brazukasTeam: captain1InMainList && captain1 ? [captain1] : [],
        hermanosTeam: captain2InMainList && captain2 ? [captain2] : [],
        availablePlayers: mainPlayers,
        currentTurn: firstCaptainTeam,
        captains: {
          brazukas: captain1InMainList ? captain1 : null,
          hermanos: captain2InMainList ? captain2 : null
        },
        isInitialized: true
      }))
    }
  }, [currentMatchList, matchSettings, players, lineupState.isInitialized, lineupState.firstToChoose])

  // Listener para mudanças em tempo real na escalação
  useEffect(() => {
    const unsubscribe = lineupService.onCurrentLineupChange((lineupData) => {
      if (lineupData) {
        setLineupState(prev => ({
          ...prev,
          brazukasTeam: lineupData.brazukasTeam || [],
          hermanosTeam: lineupData.hermanosTeam || [],
          availablePlayers: lineupData.availablePlayers || prev.availablePlayers,
          currentTurn: lineupData.currentTurn || 'brazukas',
          isComplete: lineupData.isComplete || false,
          captains: lineupData.captains || prev.captains,
          firstToChoose: lineupData.firstToChoose || prev.firstToChoose
        }))
      }
    })

    return () => unsubscribe()
  }, [])

  // Monitorar mudanças na lista de jogadores para substituição automática
  useEffect(() => {
    if (lineupState.isInitialized && currentMatchList?.players) {
      const currentPlayerIds = currentMatchList.players
        .filter(p => !p.isWaitingList)
        .map(p => p.id)
      
      // Verificar se algum jogador escalado saiu da lista
      const updatedBrazukasTeam = lineupState.brazukasTeam.filter(player => 
        currentPlayerIds.includes(player.id)
      )
      const updatedHermanosTeam = lineupState.hermanosTeam.filter(player => 
        currentPlayerIds.includes(player.id)
      )
      
      // Se algum jogador foi removido, substituir automaticamente
      if (updatedBrazukasTeam.length < lineupState.brazukasTeam.length || 
          updatedHermanosTeam.length < lineupState.hermanosTeam.length) {
        
        const newPlayers = currentMatchList.players
          .filter(p => !p.isWaitingList && 
                      p.id !== matchSettings.captain1 && 
                      p.id !== matchSettings.captain2 &&
                      !updatedBrazukasTeam.some(bp => bp.id === p.id) &&
                      !updatedHermanosTeam.some(hp => hp.id === p.id))
        
        // Substituir jogadores removidos pelos novos da lista
        const removedFromBrazukas = lineupState.brazukasTeam.length - updatedBrazukasTeam.length
        const removedFromHermanos = lineupState.hermanosTeam.length - updatedHermanosTeam.length
        
        let newBrazukasTeam = [...updatedBrazukasTeam]
        let newHermanosTeam = [...updatedHermanosTeam]
        let availableForSubstitution = [...newPlayers]
        
        // Substituir no time Brazukas
        for (let i = 0; i < removedFromBrazukas && availableForSubstitution.length > 0; i++) {
          const substitute = availableForSubstitution.shift()
          newBrazukasTeam.push(substitute)
        }
        
        // Substituir no time Hermanos
        for (let i = 0; i < removedFromHermanos && availableForSubstitution.length > 0; i++) {
          const substitute = availableForSubstitution.shift()
          newHermanosTeam.push(substitute)
        }
        
        setLineupState(prev => ({
          ...prev,
          brazukasTeam: newBrazukasTeam,
          hermanosTeam: newHermanosTeam,
          availablePlayers: availableForSubstitution
        }))
      }
    }
  }, [currentMatchList?.players, lineupState.isInitialized, matchSettings])

  const handlePlayerSelection = async (player) => {
    if (!isCurrentUserTurn()) return

    const currentTeam = lineupState.currentTurn
    const oppositeTeam = currentTeam === 'brazukas' ? 'hermanos' : 'brazukas'

    const newAvailablePlayers = lineupState.availablePlayers.filter(p => p.id !== player.id)
    const newTeamPlayers = [...lineupState[`${currentTeam}Team`], player]
    const isComplete = newAvailablePlayers.length === 0

    const newLineupState = {
      ...lineupState,
      [`${currentTeam}Team`]: newTeamPlayers,
      availablePlayers: newAvailablePlayers,
      currentTurn: isComplete ? currentTeam : oppositeTeam,
      isComplete,
      captains: lineupState.captains,
      firstToChoose: lineupState.firstToChoose
    }

    // Atualizar estado local imediatamente
    setLineupState(newLineupState)

    // Salvar no banco de dados em tempo real
    try {
      await lineupService.saveLineup({
        brazukasTeam: newLineupState.brazukasTeam,
        hermanosTeam: newLineupState.hermanosTeam,
        availablePlayers: newLineupState.availablePlayers,
        currentTurn: newLineupState.currentTurn,
        isComplete: newLineupState.isComplete,
        captains: newLineupState.captains,
        firstToChoose: newLineupState.firstToChoose,
        isActive: true,
        updatedAt: new Date()
      })
    } catch (error) {
      console.error('Erro ao salvar escalação:', error)
    }
  }

  const handleResetLineup = () => {
    if (currentMatchList?.players && matchSettings) {
      const captain1 = players.find(p => p.id === matchSettings.captain1)
      const captain2 = players.find(p => p.id === matchSettings.captain2)
      
      if (captain1 && captain2) {
        const mainPlayers = currentMatchList.players
          .filter(p => !p.isWaitingList && p.id !== matchSettings.captain1 && p.id !== matchSettings.captain2)
          .map(player => ({
            ...player,
            displayName: player.isGuest ? player.name : player.name,
            isGuest: player.isGuest || false,
            invitedBy: player.invitedBy || null,
            originalName: player.originalName || player.name,
            rating: player.rating || 5
          }))

        setLineupState(prev => ({
          ...prev,
          brazukasTeam: [captain1],
          hermanosTeam: [captain2],
          availablePlayers: mainPlayers,
          currentTurn: prev.firstToChoose,
          isComplete: false,
          captains: {
            brazukas: captain1,
            hermanos: captain2
          }
        }))
      }
    }
  }

  const handleStartMatch = () => {
    if (onStartMatch) {
      onStartMatch({
        brazukasTeam: lineupState.brazukasTeam,
        hermanosTeam: lineupState.hermanosTeam,
        captains: lineupState.captains
      })
    }
  }

  // Função para finalizar escalação e enviar para WhatsApp
  const handleFinishLineup = async () => {
    try {
      // Organizar times com goleiros primeiro
      const organizeBrazukasTeam = () => {
        const goalkeepers = lineupState.brazukasTeam.filter(p => p.position === 'Goleiro')
        const fieldPlayers = lineupState.brazukasTeam.filter(p => p.position !== 'Goleiro')
        return [...goalkeepers, ...fieldPlayers]
      }

      const organizeHermanosTeam = () => {
        const goalkeepers = lineupState.hermanosTeam.filter(p => p.position === 'Goleiro')
        const fieldPlayers = lineupState.hermanosTeam.filter(p => p.position !== 'Goleiro')
        return [...goalkeepers, ...fieldPlayers]
      }

      const brazukasOrganized = organizeBrazukasTeam()
      const hermanosOrganized = organizeHermanosTeam()

      // Criar mensagem formatada para WhatsApp
      const message = `🏆 *ESCALAÇÃO DEFINIDA* 🏆

🇧🇷 *BRAZUKAS* 🇧🇷
${brazukasOrganized.map((player, index) => `${index + 1}. ${player.name} ${player.position === 'Goleiro' ? '🥅' : ''}`).join('\n')}

🇦🇷 *HERMANOS* 🇦🇷  
${hermanosOrganized.map((player, index) => `${index + 1}. ${player.name} ${player.position === 'Goleiro' ? '🥅' : ''}`).join('\n')}

⚽ *BOA PARTIDA A TODOS!* ⚽`

      // Codificar mensagem para URL
      const encodedMessage = encodeURIComponent(message)
      const whatsappUrl = `https://wa.me/?text=${encodedMessage}`

      // Abrir WhatsApp
      window.open(whatsappUrl, '_blank')

      // Iniciar a partida automaticamente
      if (onStartMatch) {
        onStartMatch({
          brazukasTeam: lineupState.brazukasTeam,
          hermanosTeam: lineupState.hermanosTeam,
          captains: lineupState.captains
        })
      }

    } catch (error) {
      console.error("Erro ao finalizar escalação:", error)
    }
  }

  const handleCaptainSelection = (team, playerId) => {
    const selectedPlayer = players.find(p => p.id === playerId)
    if (selectedPlayer) {
      setLineupState(prev => ({
        ...prev,
        captains: {
          ...prev.captains,
          [team]: selectedPlayer
        }
      }))
    }
  }

  // Função para salvar capitães
  const handleSaveCaptains = async () => {
    try {
      if (lineupState.captains.brazukas && lineupState.captains.hermanos) {
        // Salvar capitães nas configurações da partida
        if (onSaveLineup) {
          onSaveLineup({
            type: 'captains_selection',
            captains: lineupState.captains
          })
        }
        setShowCaptainSelection(false)
      }
    } catch (error) {
      console.error('Erro ao salvar capitães:', error)
    }
  }

  const renderTeamCard = (team, teamName, flag, color) => {
    const teamPlayers = lineupState[`${team}Team`]
    const captain = lineupState.captains[team]
    
    return (
      <Card className={`bg-card/95 backdrop-blur-sm border-border/50 ${
        lineupState.currentTurn === team && !lineupState.isComplete ? 'ring-2 ring-yellow-400' : ''
      }`}>
        <CardHeader className="text-center">
          <CardTitle className={`text-xl font-bold flex items-center justify-center gap-2 ${color}`}>
            <span className="text-2xl">{flag}</span>
            {teamName}
          </CardTitle>
          {captain && (
            <div className="flex items-center justify-center gap-2">
              <Crown className="w-4 h-4 text-yellow-400" />
              <span className="text-sm text-muted-foreground">
                Capitão: {captain.name}
              </span>
            </div>
          )}
          <CardDescription className="text-muted-foreground">
            {teamPlayers.length} jogadores
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 min-h-96">
            {teamPlayers.map((player, index) => (
              <div key={player.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                  <AvatarFallback>
                    <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="font-semibold text-foreground">{player.name}</div>
                  <div className="text-sm text-muted-foreground">{player.position}</div>
                </div>
                <Badge variant="outline" className="text-xs">
                  #{index + 1}
                </Badge>
              </div>
            ))}
            
            {teamPlayers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum jogador selecionado
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Users className="w-6 h-6 text-yellow-500" />
              Escalação dos Times
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {isCurrentUserCaptain() 
                ? `Você é capitão! ${isCurrentUserTurn() ? 'É sua vez de escolher' : 'Aguarde sua vez'}`
                : 'Aguarde os capitães escolherem os times'
              }
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Status da Escalação */}
        {!lineupState.isComplete && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-muted-foreground">
                    Turno atual:
                  </div>
                  <Badge className={`${
                    lineupState.currentTurn === 'brazukas' 
                      ? 'bg-green-600 text-white' 
                      : 'bg-blue-600 text-white'
                  }`}>
                    {lineupState.currentTurn === 'brazukas' ? '🇧🇷 BRAZUKAS' : '🇦🇷 HERMANOS'}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  Jogadores restantes: {lineupState.availablePlayers.length}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Times */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderTeamCard('brazukas', 'BRAZUKAS', '🇧🇷', 'text-green-400')}
          {renderTeamCard('hermanos', 'HERMANOS', '🇦🇷', 'text-blue-400')}
        </div>

        {/* Jogadores Disponíveis */}
        {lineupState.availablePlayers.length > 0 && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                <Shuffle className="w-5 h-5" />
                Jogadores Disponíveis
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {isCurrentUserTurn() ? 'Clique em um jogador para selecioná-lo' : 'Aguarde sua vez'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {lineupState.availablePlayers.map((player) => (
                  <div
                    key={player.id}
                    className={`flex items-center gap-3 p-4 bg-muted/50 rounded-lg transition-all ${
                      isCurrentUserTurn() 
                        ? 'cursor-pointer hover:bg-muted/70 hover:ring-2 hover:ring-yellow-400' 
                        : 'opacity-60'
                    }`}
                    onClick={() => isCurrentUserTurn() && handlePlayerSelection(player)}
                  >
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                      <AvatarFallback>
                        <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="font-semibold text-foreground">{player.displayName || player.name}</div>
                      <div className="text-sm text-muted-foreground">{player.position}</div>
                      {player.isGuest && (
                        <div className="text-xs text-orange-400 mt-1">
                          Convidado por {player.invitedByName}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="outline" className="text-xs">
                        Nota: {player.rating || 5}
                      </Badge>
                      {player.isGuest && (
                        <Badge variant="outline" className="text-xs text-orange-400 border-orange-400">
                          Convidado
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Botões de Ação */}
        <div className="flex justify-center gap-4 flex-wrap">
          {isCurrentUserCaptain() && (
            <Button
              onClick={handleResetLineup}
              variant="outline"
              className="border-border text-foreground hover:bg-accent"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reiniciar Escalação
            </Button>
          )}
          
          {lineupState.isComplete && isCurrentUserCaptain() && (
            <Button
              onClick={handleFinishLineup}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold px-8 py-3"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              Compartilhar Escalação
            </Button>
          )}
        </div>

        {/* Dialog de Seleção de Capitães */}
        <Dialog open={showCaptainSelection} onOpenChange={setShowCaptainSelection}>
          <DialogContent className="bg-card border-border max-w-4xl">
            <DialogHeader>
              <DialogTitle className="text-foreground">Selecionar Capitães</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Escolha os capitães para cada time
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Capitão Brazukas */}
              <div className="space-y-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-green-400 flex items-center justify-center gap-2">
                    🇧🇷 Capitão BRAZUKAS
                  </h3>
                  {lineupState.captains.brazukas && (
                    <div className="flex items-center justify-center gap-2">
                      <Crown className="w-4 h-4 text-yellow-400" />
                      <span className="text-sm text-muted-foreground">
                        {lineupState.captains.brazukas.name}
                      </span>
                    </div>
                  )}
                  <div className="mt-4">
                    <select
                      className="w-full p-2 rounded-md bg-input border border-border text-foreground"
                      onChange={(e) => handleCaptainSelection('brazukas', e.target.value)}
                      value={lineupState.captains.brazukas?.id || ''}
                    >
                      <option value="">Selecione o Capitão</option>
                      {players.map(player => (
                        <option key={player.id} value={player.id}>
                          {player.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Capitão Hermanos */}
              <div className="space-y-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-blue-400 flex items-center justify-center gap-2">
                    🇦🇷 Capitão HERMANOS
                  </h3>
                  {lineupState.captains.hermanos && (
                    <div className="flex items-center justify-center gap-2">
                      <Crown className="w-4 h-4 text-yellow-400" />
                      <span className="text-sm text-muted-foreground">
                        {lineupState.captains.hermanos.name}
                      </span>
                    </div>
                  )}
                  <div className="mt-4">
                    <select
                      className="w-full p-2 rounded-md bg-input border border-border text-foreground"
                      onChange={(e) => handleCaptainSelection('hermanos', e.target.value)}
                      value={lineupState.captains.hermanos?.id || ''}
                    >
                      <option value="">Selecione o Capitão</option>
                      {players.map(player => (
                        <option key={player.id} value={player.id}>
                          {player.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button onClick={() => setShowCaptainSelection(false)} variant="outline">
                Cancelar
              </Button>
              <Button onClick={handleSaveCaptains} disabled={!lineupState.captains.brazukas || !lineupState.captains.hermanos}>
                Salvar Capitães
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}