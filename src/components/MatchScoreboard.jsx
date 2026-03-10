import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Target, Users, Clock, Share2, Trophy, Plus, BarChart3, Minus, ListChecks } from 'lucide-react'
import { scoreboardService, lineupService, statsService, teamStatsService, goalkeeperStatsService, matchListService, settingsService } from '../lib/firestoreService'
import { getProfileImageByPosition } from "../lib/playerImages"

export default function MatchScoreboard({
  matchPlayers = [],
  currentUser,
  onSaveScore,
  onShareWhatsApp,
  onFinishMatch
}) {
  const [scoreData, setScoreData] = useState({
    goals: [],
    assists: [],
    penalties: [],
    brazukasScore: 0,
    hermanosScore: 0,
    isActive: true
  })
  const [selectedTeam, setSelectedTeam] = useState("")
  const [selectedGoalScorer, setSelectedGoalScorer] = useState("")
  const [selectedAssist, setSelectedAssist] = useState("")
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false)
  const [isAssistModalOpen, setIsAssistModalOpen] = useState(false)
  const [isPenaltyModalOpen, setIsPenaltyModalOpen] = useState(false) // Novo estado para modal de pênalti
  const [penaltyTeam, setPenaltyTeam] = useState("") // Time que sofreu o pênalti
  const [penaltyTaker, setPenaltyTaker] = useState("")
  const [penaltyOutcome, setPenaltyOutcome] = useState("") // scored, missed, saved
  const [goalkeeperInGoal, setGoalkeeperInGoal] = useState(null) // Goleiro que estava no gol
  const [currentTime, setCurrentTime] = useState(new Date())
  const [currentLineup, setCurrentLineup] = useState(null)
  const [isBatchEditOpen, setIsBatchEditOpen] = useState(false)
  const [batchStats, setBatchStats] = useState([])

  // Carregar escalação atual
  useEffect(() => {
    const loadCurrentLineup = async () => {
      try {
        const lineup = await lineupService.getCurrentLineup()
        setCurrentLineup(lineup)
      } catch (error) {
        console.error('Erro ao carregar escalação:', error)
      }
    }
    loadCurrentLineup()
  }, [])

  // Carregar placar atual do banco de dados
  useEffect(() => {
    const loadCurrentScore = async () => {
      try {
        const currentScore = await scoreboardService.getCurrentScore()
        if (currentScore) {
          setScoreData(currentScore)
        }
      } catch (error) {
        console.error('Erro ao carregar placar:', error)
      }
    }
    loadCurrentScore()

    // Listener para mudanças em tempo real
    const unsubscribe = scoreboardService.onCurrentScoreChange((newScore) => {
      if (newScore) {
        setScoreData(newScore)
      }
    })

    return () => unsubscribe && unsubscribe()
  }, [])

  // Timer para atualizar o tempo atual
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Obter jogadores da escalação
  const getBrazukasPlayers = () => {
    return currentLineup?.brazukasTeam || []
  }

  const getHermanosPlayers = () => {
    return currentLineup?.hermanosTeam || []
  }

  const handleGoalClick = (team) => {
    setSelectedTeam(team)
    setSelectedGoalScorer('')
    setSelectedAssist('')
    setIsGoalModalOpen(true)
  }

  const handleGoalScorerSelect = (playerId) => {
    setSelectedGoalScorer(playerId)
    setIsGoalModalOpen(false)
    setIsAssistModalOpen(true)
  }

  const handleAssistSelect = (playerId) => {
    setSelectedAssist(playerId)
    setIsAssistModalOpen(false) // Fechar o modal de assistência aqui
    // handleAddGoal() será chamado no useEffect que monitora selectedAssist
  }

  const handlePenaltyClick = (team) => {
    setPenaltyTeam(team)
    setPenaltyTaker("")
    setPenaltyOutcome("")
    
    const opposingGoalkeepers = team === "brazukas" ? getHermanosPlayers().filter(p => p.position === "Goleiro") : getBrazukasPlayers().filter(p => p.position === "Goleiro");
    if (opposingGoalkeepers.length > 0) {
      setGoalkeeperInGoal(opposingGoalkeepers[0].id);
    } else {
      setGoalkeeperInGoal(null);
    }
    setIsPenaltyModalOpen(true)
  }

  const handlePenaltySubmit = async (penaltyData) => {
    const { team, takerId, outcome, goalkeeperId } = penaltyData
    const taker = [...getBrazukasPlayers(), ...getHermanosPlayers()].find(p => p.id === takerId)
    const goalkeeper = [...getBrazukasPlayers(), ...getHermanosPlayers()].find(p => p.id === goalkeeperId)
    
    const newPenalty = {
      team, // Time que sofreu o pênalti
      takerId,
      takerName: taker?.name || 'Desconhecido',
      outcome, // scored, saved
      goalkeeperId,
      goalkeeperName: goalkeeper?.name || 'Desconhecido',
      timestamp: new Date().toISOString()
    }

    setScoreData(prev => {
      const newData = { ...prev }
      newData.penalties = [...prev.penalties, newPenalty]

      // Se for gol de pênalti, atualizar placar e contabilizar gol para o batedor
      if (outcome === 'scored') {
        // Determinar o time do batedor
        const takerTeam = getPlayerTeam(takerId)
        
        // Adicionar gol para o batedor
        const goalData = {
          playerId: takerId,
          playerName: taker?.name || 'Desconhecido',
          team: takerTeam, // Time do batedor
          timestamp: new Date().toISOString(),
          isPenalty: true // Marcar como gol de pênalti
        }
        newData.goals = [...prev.goals, goalData]
        
        // Atualizar placar baseado no time do batedor
        if (takerTeam === 'brazukas') {
          newData.brazukasScore = prev.brazukasScore + 1
        } else {
          newData.hermanosScore = prev.hermanosScore + 1
        }
      }
      scoreboardService.updateScore(newData)
      return newData
    })

    // Atualizar estatísticas do goleiro
    if (goalkeeperId) {
      // Sempre contabilizar 1 pênalti sofrido para o goleiro que defendeu/sofreu o gol
      await goalkeeperStatsService.updateGoalkeeperStats(goalkeeperId, { penaltiesSuffered: 1 });

      if (outcome === 'saved') {
        await goalkeeperStatsService.updateGoalkeeperStats(goalkeeperId, { penaltiesDefended: 1 });
      }
    }

    setIsPenaltyModalOpen(false)
  }

  // Novo useEffect para chamar handleAddGoal quando selectedAssist for definido
  useEffect(() => {
    if (selectedGoalScorer && selectedTeam && selectedAssist !== "") {
      handleAddGoal()
    }
  }, [selectedAssist])

  const handleAddGoal = () => {
    if (!selectedGoalScorer || !selectedTeam) return

    const goalScorer = [...getBrazukasPlayers(), ...getHermanosPlayers()].find(p => p.id === selectedGoalScorer)
    if (!goalScorer) return

    const goalData = {
      playerId: selectedGoalScorer,
      playerName: goalScorer.name,
      team: selectedTeam,
      timestamp: new Date().toISOString()
    }

    const assistData = selectedAssist && selectedAssist !== 'none' ? {
      playerId: selectedAssist,
      playerName: [...getBrazukasPlayers(), ...getHermanosPlayers()].find(p => p.id === selectedAssist)?.name,
      team: selectedTeam,
      timestamp: new Date().toISOString()
    } : null

    setScoreData(prev => {
      const newData = { ...prev }
      
      newData.goals = [...prev.goals, goalData]
      if (assistData) {
        newData.assists = [...(prev.assists || []), assistData]
      }
      
      // Atualizar placar
      if (selectedTeam === 'brazukas') {
        newData.brazukasScore = prev.brazukasScore + 1
      } else {
        newData.hermanosScore = prev.hermanosScore + 1
      }

      console.log('ScoreData após adicionar gol/assistência:', newData)

      // Salvar no banco de dados
      scoreboardService.updateScore(newData)
      
      return newData
    })

    // Resetar seleções
    setSelectedTeam('')
    setSelectedGoalScorer('')
    setSelectedAssist('')
    setIsAssistModalOpen(false)
  }

  const handleRemoveAction = (type, index) => {
    setScoreData(prev => {
      const newData = { ...prev }
      
      if (type === 'goal') {
        const removedGoal = prev.goals[index]
        newData.goals = prev.goals.filter((_, i) => i !== index)
        
        // Atualizar placar
        if (removedGoal.team === 'brazukas') {
          newData.brazukasScore = Math.max(0, prev.brazukasScore - 1)
        } else {
          newData.hermanosScore = Math.max(0, prev.hermanosScore - 1)
        }
      } else if (type === 'assist') {
        newData.assists = prev.assists.filter((_, i) => i !== index)
      } else if (type === 'penalty') {
        const removedPenalty = prev.penalties[index]
        newData.penalties = prev.penalties.filter((_, i) => i !== index)
        
        // Se o pênalti removido foi convertido, também remover o gol correspondente e atualizar placar
        if (removedPenalty.outcome === 'scored') {
          // Encontrar e remover o gol de pênalti correspondente
          const penaltyGoalIndex = newData.goals.findIndex(goal => 
            goal.playerId === removedPenalty.takerId && 
            goal.isPenalty && 
            Math.abs(new Date(goal.timestamp) - new Date(removedPenalty.timestamp)) < 1000
          )
          
          if (penaltyGoalIndex !== -1) {
            const removedGoal = newData.goals[penaltyGoalIndex]
            newData.goals = newData.goals.filter((_, i) => i !== penaltyGoalIndex)
            
            // Atualizar placar
            if (removedGoal.team === 'brazukas') {
              newData.brazukasScore = Math.max(0, newData.brazukasScore - 1)
            } else {
              newData.hermanosScore = Math.max(0, newData.hermanosScore - 1)
            }
          }
        }
      }

      console.log('ScoreData após remover ação:', newData)
      // Salvar no banco de dados
      scoreboardService.updateScore(newData)
      
      return newData
    })
  }

  const handleClearScore = async () => {
    if (window.confirm('Tem certeza que deseja limpar o placar? Esta ação não pode ser desfeita.')) {
      const clearedData = {
        goals: [],
        assists: [],
        startTime: new Date().toISOString(),
        brazukasScore: 0,
        hermanosScore: 0,
        isActive: true
      }
      
      setScoreData(clearedData)
      await scoreboardService.updateScore(clearedData)
    }
  }

  const getPlayerTeam = (playerId) => {
    if (!currentLineup) return 'brazukas' // Default
    
    const inBrazukas = currentLineup.brazukasTeam?.some(p => p.id === playerId)
    const inHermanos = currentLineup.hermanosTeam?.some(p => p.id === playerId)
    
    if (inBrazukas) return 'brazukas'
    if (inHermanos) return 'hermanos'
    return 'brazukas' // Default
  }

  const formatMatchTime = () => {
    const start = new Date(scoreData.startTime)
    const now = new Date()
    const diffMs = now - start
    const diffMins = Math.floor(diffMs / 60000)
    return `${diffMins} min`
  }

  const getPlayerStats = (playerId) => {
    const goals = scoreData.goals.filter(g => g.playerId === playerId).length
    const assists = scoreData.assists.filter(a => a.playerId === playerId).length
    return { goals, assists }
  }

  const handleOpenBatchEdit = () => {
    const allPlayers = [...getBrazukasPlayers(), ...getHermanosPlayers()]
    const initialStats = allPlayers.map(player => {
      const stats = getPlayerStats(player.id)
      return {
        id: player.id,
        name: player.name,
        team: getPlayerTeam(player.id),
        goals: stats.goals,
        assists: stats.assists
      }
    })
    setBatchStats(initialStats)
    setIsBatchEditOpen(true)
  }

  const handleBatchStatChange = (playerId, field, value) => {
    setBatchStats(prev => prev.map(p => 
      p.id === playerId ? { ...p, [field]: parseInt(value) || 0 } : p
    ))
  }

  const handleSaveBatchStats = async () => {
    try {
      const newGoals = []
      const newAssists = []
      let brazukasScore = 0
      let hermanosScore = 0

      batchStats.forEach(player => {
        // Criar gols
        for (let i = 0; i < player.goals; i++) {
          newGoals.push({
            playerId: player.id,
            playerName: player.name,
            team: player.team,
            timestamp: new Date().toISOString()
          })
          if (player.team === 'brazukas') brazukasScore++
          else hermanosScore++
        }
        // Criar assistências
        for (let i = 0; i < player.assists; i++) {
          newAssists.push({
            playerId: player.id,
            playerName: player.name,
            team: player.team,
            timestamp: new Date().toISOString()
          })
        }
      })

      const updatedScoreData = {
        ...scoreData,
        goals: newGoals,
        assists: newAssists,
        brazukasScore,
        hermanosScore,
        updatedAt: new Date().toISOString()
      }

      setScoreData(updatedScoreData)
      await scoreboardService.updateScore(updatedScoreData)
      setIsBatchEditOpen(false)
      alert('Estatísticas atualizadas com sucesso!')
    } catch (error) {
      console.error('Erro ao salvar estatísticas em lote:', error)
      alert('Erro ao salvar estatísticas')
    }
  }

  const generateWhatsAppMessage = async () => {
    const allActions = [
      ...scoreData.goals.map(g => ({ ...g, type: 'goal' })),
      ...scoreData.assists.map(a => ({ ...a, type: 'assist' })),
      ...scoreData.penalties.filter(p => p.outcome === 'scored').map(p => ({ ...p, type: 'penaltyGoal' }))
    ].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))

    let message = `🏆 *RESULTADO MEIA BOCA FUT 7* 🏆\n\n`
    message += `🇧🇷 *BRAZUKAS* ${scoreData.brazukasScore} x ${scoreData.hermanosScore} *HERMANOS* 🇦🇷\n\n`
    message += `⏱️ *Tempo:* ${formatMatchTime()}\n\n`

    if (allActions.length > 0) {
      message += `📊 *LANCES DA PARTIDA:*\n`
      allActions.forEach((action, index) => {
        let emoji = '';
        let team = action.team === 'brazukas' ? '🇧🇷' : '🇦🇷';
        if (action.type === 'goal') {
          emoji = '⚽';
        } else if (action.type === 'assist') {
          emoji = '🅰️';
        } else if (action.type === 'penaltyGoal') {
          emoji = '🎯'; // Emoji para gol de pênalti
        }
        message += `${emoji} ${action.playerName || action.takerName} ${team}\n`
      })
      message += `\n`
    }

    // Estatísticas dos jogadores da escalação
    const escalatedPlayers = [...getBrazukasPlayers(), ...getHermanosPlayers()]
    const playerStats = escalatedPlayers.map(player => {
      const stats = getPlayerStats(player.id)
      return { ...player, ...stats }
    }).filter(p => p.goals > 0 || p.assists > 0)

    if (playerStats.length > 0) {
      message += `📈 *ESTATÍSTICAS:*\n`
      playerStats.forEach(player => {
        if (player.goals > 0 || player.assists > 0) {
          message += `${player.name}: `
          if (player.goals > 0) message += `${player.goals} gol${player.goals > 1 ? 's' : ''} `
          if (player.assists > 0) message += `${player.assists} assist${player.assists > 1 ? 's' : ''} (A) `
          message += `\n`
        }
      })
    }

    return message
  }

  const handleShare = async () => {
    const message = await generateWhatsAppMessage()
    const encodedMessage = encodeURIComponent(message)
    if (onShareWhatsApp) {
      onShareWhatsApp(encodedMessage)
    } else {
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank')
    }
  }

  const handleFinishMatch = async () => {
      try {
        // Gerar mensagem do WhatsApp com resultado final
        const message = await generateWhatsAppMessage()
        const encodedMessage = encodeURIComponent(message)
        
        // Abrir WhatsApp automaticamente
        window.open(`https://wa.me/?text=${encodedMessage}`, '_blank')
        
        // Preparar estatísticas vinculadas aos jogadores para APLICAÇÃO DIRETA AO RANKING
        const allPlayers = [...getBrazukasPlayers(), ...getHermanosPlayers()]
        
        // Salvar estatísticas da partida para histórico
        const matchStats = {
          goals: scoreData.goals,
          assists: scoreData.assists,
          penalties: scoreData.penalties, // Incluir pênaltis
          finalScore: {
            brazukas: scoreData.brazukasScore,
            hermanos: scoreData.hermanosScore
          },
          matchDate: new Date().toISOString(),
          players: allPlayers,
          playerStats: allPlayers.map(player => ({
            playerId: player.id,
            playerName: player.name,
            goals: scoreData.goals.filter(g => g.playerId === player.id).length,
            assists: scoreData.assists.filter(a => a.playerId === player.id).length,
            saves: 0,
            team: getPlayerTeam(player.id)
          })),
          duration: formatMatchTime()
        }
        console.log("Salvando estatísticas da partida:", matchStats)
        // Salvar estatísticas para histórico (o status agora é 'applied' no firestoreService.js)
        await scoreboardService.saveMatchStats(matchStats)
        
        // Aplicar as estatísticas ao ranking e atualizar o pódio
        if (onFinishMatch) {
          // onFinishMatch é a função que está no MainApp.jsx e que foi corrigida para aplicar as estatísticas
          // diretamente ao ranking e atualizar o pódio.
          onFinishMatch(matchStats) 
        }

        // Atualizar estatísticas dos times
        const brazukasScore = scoreData.brazukasScore
        const hermanosScore = scoreData.hermanosScore

        if (brazukasScore > hermanosScore) {
          await teamStatsService.updateTeamStats("brazukas", { wins: 1, goalsFor: brazukasScore, goalsAgainst: hermanosScore })
          await teamStatsService.updateTeamStats("hermanos", { losses: 1, goalsFor: hermanosScore, goalsAgainst: brazukasScore })
        } else if (hermanosScore > brazukasScore) {
          await teamStatsService.updateTeamStats("hermanos", { wins: 1, goalsFor: hermanosScore, goalsAgainst: brazukasScore })
          await teamStatsService.updateTeamStats("brazukas", { losses: 1, goalsFor: brazukasScore, goalsAgainst: hermanosScore })
        } else {
          await teamStatsService.updateTeamStats("brazukas", { draws: 1, goalsFor: brazukasScore, goalsAgainst: hermanosScore })
          await teamStatsService.updateTeamStats("hermanos", { draws: 1, goalsFor: hermanosScore, goalsAgainst: brazukasScore })
        }
        
        // Zerar estatísticas da última partida de todos os jogadores (isso será feito no MainApp.jsx)
        // await scoreboardService.clearLastMatchStats()
        
        const clearedData = {
          goals: [],
          assists: [],
          penalties: [], // Limpar pênaltis também
          startTime: new Date().toISOString(),
          brazukasScore: 0,
          hermanosScore: 0,
          isActive: true
        }
        setScoreData(clearedData)
        await scoreboardService.updateScore(clearedData)
        
        // Limpar escalação também
        await lineupService.clearCurrentLineup()
        
      } catch (error) {
        console.error("Erro ao finalizar partida:", error)
      }
  }

  const openActionDialog = (type) => {
    setActionType(type)
    setIsDialogOpen(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-500" />
              Placar da Partida
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Acompanhe o placar em tempo real
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Placar Principal */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{formatMatchTime()}</span>
              </div>
              
              <div className="flex items-center justify-center gap-8">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 mb-2">🇧🇷 BRAZUKAS</div>
                  <div className="text-6xl font-bold text-foreground">{scoreData.brazukasScore}</div>
                </div>
                
                <div className="text-4xl font-bold text-muted-foreground">X</div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400 mb-2">🇦🇷 HERMANOS</div>
                  <div className="text-6xl font-bold text-foreground">{scoreData.hermanosScore}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ações Rápidas */}
        <div className="grid grid-cols-2 gap-4">
          <Button
            onClick={() => handleGoalClick("brazukas")}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 font-semibold p-6 h-auto"
          >
            <Plus className="w-6 h-6 mr-2" />
            <div>
              <div className="text-lg">Gol</div>
              <div className="text-sm opacity-80">Brazukas</div>
            </div>
          </Button>
          
          <Button
            onClick={() => handleGoalClick("hermanos")}
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 font-semibold p-6 h-auto"
          >
            <Plus className="w-6 h-6 mr-2" />
            <div>
              <div className="text-lg">Gol</div>
              <div className="text-sm opacity-80">Hermanos</div>
            </div>
          </Button>
        </div>

        {/* Botões de Pênalti */}
        <div className="grid grid-cols-2 gap-4">
          <Button
            onClick={() => handlePenaltyClick("brazukas")}
            className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 font-semibold p-6 h-auto"
          >
            <Target className="w-6 h-6 mr-2" />
            <div>
              <div className="text-lg">Pênalti</div>
              <div className="text-sm opacity-80">Brazukas</div>
            </div>
          </Button>
          
          <Button
            onClick={() => handlePenaltyClick("hermanos")}
            className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 font-semibold p-6 h-auto"
          >
            <Target className="w-6 h-6 mr-2" />
            <div>
              <div className="text-lg">Pênalti</div>
              <div className="text-sm opacity-80">Hermanos</div>
            </div>
          </Button>
        </div>

        {/* Botões de Ação */}
        <div className="grid grid-cols-1 gap-4">
          {currentUser?.isAdmin && (
            <Button
              onClick={handleFinishMatch}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 font-semibold p-6 h-auto"
            >
              <Trophy className="w-6 h-6 mr-2" />
              <div>
                <div className="text-lg">Finalizar</div>
                <div className="text-sm opacity-80">Partida</div>
              </div>
            </Button>
          )}
          <Button
            onClick={handleOpenBatchEdit}
            className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 font-semibold p-6 h-auto"
          >
            <ListChecks className="w-6 h-6 mr-2" />
            <div>
              <div className="text-lg">Editar em Lote</div>
              <div className="text-sm opacity-80">Estatísticas</div>
            </div>
          </Button>
        </div>

        {/* Jogadores Escalados */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-yellow-400 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Jogadores Escalados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Time Brazukas */}
              <div>
                <h3 className="text-lg font-semibold text-green-400 mb-4 flex items-center gap-2">
                  🇧🇷 BRAZUKAS
                </h3>
                <div className="space-y-2">
                  {getBrazukasPlayers().map((player) => {
                    const stats = getPlayerStats(player.id)
                    return (
                      <div key={player.id} className="flex items-center justify-between p-3 bg-green-500/10 rounded-lg border border-green-500/20">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                            <AvatarFallback>
                              <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-foreground">{player.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {player.position || 'Jogador'}
                              {player.isGuest && <Badge variant="secondary" className="ml-2 text-xs">Convidado</Badge>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          {stats.goals > 0 && (
                            <Badge variant="outline" className="text-green-400 border-green-400">
                              {stats.goals} ⚽
                            </Badge>
                          )}
                          {stats.assists > 0 && (
                            <Badge variant="outline" className="text-blue-400 border-blue-400">
                              {stats.assists} 🅰️
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Time Hermanos */}
              <div>
                <h3 className="text-lg font-semibold text-blue-400 mb-4 flex items-center gap-2">
                  🇦🇷 HERMANOS
                </h3>
                <div className="space-y-2">
                  {getHermanosPlayers().map((player) => {
                    const stats = getPlayerStats(player.id)
                    return (
                      <div key={player.id} className="flex items-center justify-between p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                            <AvatarFallback>
                              <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-foreground">{player.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {player.position || 'Jogador'}
                              {player.isGuest && <Badge variant="secondary" className="ml-2 text-xs">Convidado</Badge>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          {stats.goals > 0 && (
                            <Badge variant="outline" className="text-green-400 border-green-400">
                              {stats.goals} ⚽
                            </Badge>
                          )}
                          {stats.assists > 0 && (
                            <Badge variant="outline" className="text-blue-400 border-blue-400">
                              {stats.assists} 🅰️
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Histórico de Ações */}
        {(scoreData.goals.length > 0 || scoreData.assists.length > 0 || scoreData.penalties.length > 0) && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-yellow-400 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Lances da Partida
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Gols */}
                {scoreData.goals.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-green-400 mb-2 flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Gols ({scoreData.goals.length})
                    </h3>
                    <div className="space-y-2">
                      {scoreData.goals.map((goal, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={`text-lg ${goal.team === 'brazukas' ? 'text-green-400' : 'text-blue-400'}`}>
                              {goal.team === 'brazukas' ? '🇧🇷' : '🇦🇷'}
                            </div>
                            <div>
                              <div className="font-semibold text-foreground">
                                {goal.playerName} {goal.isPenalty && '(Pênalti)'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(goal.timestamp).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          <Button
                            onClick={() => handleRemoveAction('goal', index)}
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-400"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Assistências */}
                {scoreData.assists.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-blue-400 mb-2 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Assistências ({scoreData.assists.length})
                    </h3>
                    <div className="space-y-2">
                      {scoreData.assists.map((assist, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={`text-lg ${assist.team === 'brazukas' ? 'text-green-400' : 'text-blue-400'}`}>
                              {assist.team === 'brazukas' ? '🇧🇷' : '🇦🇷'}
                            </div>
                            <div>
                              <div className="font-semibold text-foreground">{assist.playerName}</div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(assist.timestamp).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          <Button
                            onClick={() => handleRemoveAction('assist', index)}
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-400"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pênaltis */}
                {scoreData.penalties.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-yellow-400 mb-2 flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Pênaltis ({scoreData.penalties.length})
                    </h3>
                    <div className="space-y-2">
                      {scoreData.penalties.map((penalty, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={`text-lg ${penalty.team === 'brazukas' ? 'text-green-400' : 'text-blue-400'}`}>
                              {penalty.team === 'brazukas' ? '🇧🇷' : '🇦🇷'}
                            </div>
                            <div>
                              <div className="font-semibold text-foreground">
                                {penalty.takerName} - {penalty.outcome === 'scored' ? 'Convertido' : 'Defendido por ' + penalty.goalkeeperName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(penalty.timestamp).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          <Button
                            onClick={() => handleRemoveAction('penalty', index)}
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-400"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Modal de Seleção de Goleador */}
        <Dialog open={isGoalModalOpen} onOpenChange={setIsGoalModalOpen}>
          <DialogContent className="max-w-sm sm:max-w-md bg-card border-border p-4">
            <DialogHeader>
              <DialogTitle className="text-foreground">
                Marcar Gol para {selectedTeam === 'brazukas' ? 'Brazukas 🇧🇷' : 'Hermanos 🇦🇷'}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Selecione o jogador que marcou o gol.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Jogador</label>
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-2">
                  {(selectedTeam === 'brazukas' ? getBrazukasPlayers() : getHermanosPlayers()).map((player) => (
                    <Button
                      key={player.id}
                      onClick={() => handleGoalScorerSelect(player.id)}
                      variant="outline"
                      className="flex items-center gap-2 justify-start text-foreground hover:bg-accent"
                    >
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                        <AvatarFallback>
                          <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                        </AvatarFallback>
                      </Avatar>
                      <span>{player.name}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button 
                onClick={() => setIsGoalModalOpen(false)} 
                variant="outline"
                className="border-border text-foreground"
              >
                Cancelar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal de Seleção de Assistência */}
        <Dialog open={isAssistModalOpen} onOpenChange={setIsAssistModalOpen}>
          <DialogContent className="max-w-sm sm:max-w-md bg-card border-border p-4">
            <DialogHeader>
              <DialogTitle className="text-foreground">
                Marcar Assistência para {selectedTeam === 'brazukas' ? 'Brazukas 🇧🇷' : 'Hermanos 🇦🇷'}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Selecione o jogador que deu a assistência.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Jogador</label>
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-2">
                  <Button
                    onClick={() => handleAssistSelect('none')}
                    variant="outline"
                    className="flex items-center gap-2 justify-start text-foreground hover:bg-accent"
                  >
                    Ninguém
                  </Button>
                  {(selectedTeam === 'brazukas' ? getBrazukasPlayers() : getHermanosPlayers()).map((player) => (
                    <Button
                      key={player.id}
                      onClick={() => handleAssistSelect(player.id)}
                      variant="outline"
                      className="flex items-center gap-2 justify-start text-foreground hover:bg-accent"
                    >
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                        <AvatarFallback>
                          <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                        </AvatarFallback>
                      </Avatar>
                      <span>{player.name}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button 
                onClick={() => setIsAssistModalOpen(false)} 
                variant="outline"
                className="border-border text-foreground"
              >
                Cancelar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal de Pênalti */}
        <Dialog open={isPenaltyModalOpen} onOpenChange={setIsPenaltyModalOpen}>
          <DialogContent className="max-w-sm sm:max-w-md bg-card border-border p-4">
            <DialogHeader>
              <DialogTitle className="text-foreground">
                Registrar Pênalti para {penaltyTeam === 'brazukas' ? 'Brazukas 🇧🇷' : 'Hermanos 🇦🇷'}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Selecione o batedor, o resultado e o goleiro envolvido.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Batedor</label>
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-2">
                  {(penaltyTeam === 'brazukas' ? getBrazukasPlayers() : getHermanosPlayers()).map((player) => (
                    <Button
                      key={player.id}
                      onClick={() => setPenaltyTaker(player.id)}
                      variant={penaltyTaker === player.id ? 'default' : 'outline'}
                      className="flex items-center gap-2 justify-start text-foreground hover:bg-accent"
                    >
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                        <AvatarFallback>
                          <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                        </AvatarFallback>
                      </Avatar>
                      <span>{player.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Resultado</label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={() => setPenaltyOutcome("scored")}
                    variant={penaltyOutcome === "scored" ? "default" : "outline"}
                    className="text-foreground hover:bg-accent"
                  >
                    Gol
                  </Button>
                  <Button
                    onClick={() => setPenaltyOutcome("saved")}
                    variant={penaltyOutcome === "saved" ? "default" : "outline"}
                    className="text-foreground hover:bg-accent"
                  >
                    Defendido
                  </Button>
                </div>
              </div>

              {penaltyOutcome === "scored" || penaltyOutcome === "saved" ? (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Goleiro Envolvido</label>
                  <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-2">
                    {(penaltyTeam === "brazukas" ? getHermanosPlayers() : getBrazukasPlayers())
                      .filter(p => p.position === "Goleiro")
                      .map((player) => (
                        <Button
                          key={player.id}
                          onClick={() => setGoalkeeperInGoal(player.id)}
                          variant={goalkeeperInGoal === player.id ? "default" : "outline"}
                          className="flex items-center gap-2 justify-start text-foreground hover:bg-accent"
                        >
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                            <AvatarFallback>
                              <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                            </AvatarFallback>
                          </Avatar>
                          <span>{player.name}</span>
                        </Button>
                      ))}
                  </div>
                </div>
              ) : null}
            </div>

            <DialogFooter>
              <Button 
                onClick={() => setIsPenaltyModalOpen(false)} 
                variant="outline"
                className="border-border text-foreground"
              >
                Cancelar
              </Button>
              <Button 
                onClick={() => handlePenaltySubmit({ team: penaltyTeam, takerId: penaltyTaker, outcome: penaltyOutcome, goalkeeperId: goalkeeperInGoal })}
                disabled={!penaltyTaker || !penaltyOutcome || ((penaltyOutcome === "scored" || penaltyOutcome === "saved") && !goalkeeperInGoal)}
              >
                Registrar Pênalti
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Modal de Edição em Lote */}
      <Dialog open={isBatchEditOpen} onOpenChange={setIsBatchEditOpen}>
        <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-yellow-400">Edição de Estatísticas em Lote</DialogTitle>
            <DialogDescription>
              Insira gols e assistências de todos os jogadores de uma vez.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-4">
              {['brazukas', 'hermanos'].map(team => (
                <div key={team} className="space-y-2">
                  <h3 className={`font-bold flex items-center gap-2 ${team === 'brazukas' ? 'text-green-400' : 'text-blue-400'}`}>
                    {team === 'brazukas' ? '🇧🇷 BRAZUKAS' : '🇦🇷 HERMANOS'}
                  </h3>
                  <div className="bg-muted/30 rounded-lg overflow-hidden border border-border/50">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="p-2 text-left">Jogador</th>
                          <th className="p-2 text-center w-20">Gols</th>
                          <th className="p-2 text-center w-20">Assist.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {batchStats.filter(p => p.team === team).map(player => (
                          <tr key={player.id} className="hover:bg-white/5">
                            <td className="p-2 font-medium">{player.name}</td>
                            <td className="p-2">
                              <Input 
                                type="number" 
                                min="0" 
                                value={player.goals} 
                                onChange={(e) => handleBatchStatChange(player.id, 'goals', e.target.value)}
                                className="h-8 text-center bg-background border-border"
                              />
                            </td>
                            <td className="p-2">
                              <Input 
                                type="number" 
                                min="0" 
                                value={player.assists} 
                                onChange={(e) => handleBatchStatChange(player.id, 'assists', e.target.value)}
                                className="h-8 text-center bg-background border-border"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBatchEditOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveBatchStats} className="bg-green-600 hover:bg-green-700">Salvar Todas Estatísticas</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}



