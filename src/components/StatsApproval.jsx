import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { CheckCircle, XCircle, Clock, Eye, Users, BarChart3, Trophy } from 'lucide-react'
import { statsService, scoreboardService } from '../lib/firestoreService'
import { getProfileImageByPosition } from '../lib/playerImages'

export default function StatsApproval({
  onApproveEvaluation,
  onRejectEvaluation,
  onAllStatsApproved // Nova prop de callback
}) {
  const [pendingEvaluations, setPendingEvaluations] = useState([])
  const [selectedEvaluation, setSelectedEvaluation] = useState(null)
  const [editingEvaluation, setEditingEvaluation] = useState(null)
  const [editForm, setEditForm] = useState({ goals: 0, assists: 0, saves: 0 })
  const [loading, setLoading] = useState(true)
  const [lastMatchStats, setLastMatchStats] = useState(null)
  const [topPlayers, setTopPlayers] = useState({
    goleador: null,
    maestroPifador: null,
    muralha: null,
  })

  useEffect(() => {
    const fetchPendingEvaluations = async () => {
      setLoading(true)
      try {
        const evaluations = await statsService.getPendingEvaluations()
        setPendingEvaluations(evaluations)
      } catch (error) {
        console.error("Erro ao buscar avaliações pendentes:", error)
      }
      setLoading(false)
    }

    const fetchLastMatchStats = async () => {
      try {
        const stats = await scoreboardService.getLastMatchStats()
        if (stats) {
          setLastMatchStats(stats)
          // Calcular top players apenas para usuários não convidados
          const allPlayersStats = stats.playerStats
            .map(ps => ({
              ...ps,
              profileImageUrl: stats.players.find(p => p.id === ps.playerId)?.profileImageUrl || getProfileImageByPosition(stats.players.find(p => p.id === ps.playerId)?.position || 'default'),
              position: stats.players.find(p => p.id === ps.playerId)?.position || 'Jogador',
              isGuest: stats.players.find(p => p.id === ps.playerId)?.isGuest || false
            }))
            .filter(ps => !ps.isGuest) // Excluir convidados do pódio

          const goleador = allPlayersStats.sort((a, b) => b.goals - a.goals)[0]
          const maestroPifador = allPlayersStats.sort((a, b) => b.assists - a.assists)[0]
          const muralha = allPlayersStats.sort((a, b) => b.saves - a.saves)[0]

          setTopPlayers({
            goleador: goleador && goleador.goals > 0 ? goleador : null,
            maestroPifador: maestroPifador && maestroPifador.assists > 0 ? maestroPifador : null,
            muralha: muralha && muralha.saves > 0 ? muralha : null,
          })
        }
      } catch (error) {
        console.error("Erro ao buscar estatísticas da última partida:", error)
      }
    }

    fetchPendingEvaluations()
    fetchLastMatchStats()

    // Opcional: Adicionar um listener em tempo real se as avaliações puderem mudar dinamicamente
    // const unsubscribe = statsService.onPendingEvaluationsChange(setPendingEvaluations);
    // return () => unsubscribe();
  }, [])

  const handleApprove = async (evaluation) => {
    try {
      await onApproveEvaluation(evaluation.id)
      await statsService.addStatsToUserRanking(evaluation.playerId, evaluation.stats)
      await statsService.addStatsToLastMatch(evaluation.playerId, evaluation.stats)

      // Atualizar a lista de avaliações pendentes
      const evaluations = await statsService.getPendingEvaluations()
      setPendingEvaluations(evaluations)
      setSelectedEvaluation(null)

      // Se não há mais avaliações pendentes, atualizar o pódio
      if (evaluations.length === 0) {
        await scoreboardService.updateLastMatchPodium()
        if (onAllStatsApproved) {
          onAllStatsApproved()
        }
      }

      alert("Estatísticas aprovadas e vinculadas ao ranking do jogador!")
    } catch (error) {
      console.error("Erro ao aprovar estatísticas:", error)
      alert("Erro ao aprovar estatísticas. Tente novamente.")
    }
  }

  const handleReject = async (evaluationId) => {
    await onRejectEvaluation(evaluationId)
    const evaluations = await statsService.getPendingEvaluations()
    setPendingEvaluations(evaluations)
    setSelectedEvaluation(null)
  }

  const handleEditStats = (evaluation) => {
    setEditingEvaluation(evaluation)
    setEditForm({
      goals: evaluation.stats.goals || 0,
      assists: evaluation.stats.assists || 0,
      saves: evaluation.stats.saves || 0
    })
  }

  const handleSaveEdit = async () => {
    try {
      // Atualizar a avaliação com as novas estatísticas no Firebase
      await statsService.updateEvaluation(editingEvaluation.id, { stats: editForm })
      
      // Atualizar a lista local de avaliações pendentes
      setPendingEvaluations(prev => 
        prev.map(evaluation => 
          evaluation.id === editingEvaluation.id 
            ? { ...evaluation, stats: editForm }
            : evaluation
        )
      )
      
      setEditingEvaluation(null)
      alert('Estatísticas editadas com sucesso! Agora você pode aprová-las.')
    } catch (error) {
      console.error('Erro ao salvar edição:', error)
      alert('Erro ao salvar estatísticas. Tente novamente.')
    }
  }

  const handleEditFormChange = (field, value) => {
    setEditForm(prev => ({
      ...prev,
      [field]: parseInt(value) || 0
    }))
  }

  const calculateAverageRating = (ratings) => {
    if (!ratings || typeof ratings !== 'object') return 0
    const values = Object.values(ratings).filter(rating => rating != null && !isNaN(rating))
    if (values.length === 0) return 0
    return (values.reduce((sum, rating) => sum + rating, 0) / values.length).toFixed(1)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4 flex items-center justify-center">
        <div className="text-center text-yellow-400 text-xl">Carregando avaliações...</div>
      </div>
    )
  }

  if (pendingEvaluations.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-500" />
                Nenhuma Avaliação Pendente
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Todas as avaliações foram processadas
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Estatísticas da Última Partida */}
        {lastMatchStats && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
                <BarChart3 className="w-6 h-6 text-yellow-500" />
                Estatísticas da Última Partida
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Resumo da partida finalizada em {new Date(lastMatchStats.matchDate).toLocaleDateString()} às {new Date(lastMatchStats.matchDate).toLocaleTimeString()}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <div className="text-2xl font-bold text-green-400">{lastMatchStats.goals.length}</div>
                  <div className="text-sm text-muted-foreground">Gols</div>
                </div>
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-400">{lastMatchStats.assists.length}</div>
                  <div className="text-sm text-muted-foreground">Assistências</div>
                </div>
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-400">{lastMatchStats.playerStats.reduce((acc, curr) => acc + curr.saves, 0)}</div>
                  <div className="text-sm text-muted-foreground">Defesas</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        {/* Pódio de Melhores Jogadores */}
        {(topPlayers.goleador || topPlayers.maestroPifador || topPlayers.muralha) && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
                <Trophy className="w-6 h-6 text-yellow-500" />
                Pódio da Última Partida
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Destaques da última partida
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {topPlayers.goleador && (
                <div className="flex flex-col items-center text-center bg-muted/50 p-4 rounded-lg">
                  <Badge className="bg-green-500 text-white mb-2">GOLEADOR</Badge>
                  <Avatar className="w-20 h-20 mb-2 border-2 border-green-500">
                    <AvatarImage src={lastMatchStats?.players.find(p => p.id === topPlayers.goleador.playerId)?.profileImageUrl || getProfileImageByPosition(topPlayers.goleador.position || 'default')} />
                    <AvatarFallback>
                      <img src={getProfileImageByPosition(topPlayers.goleador.position || 'default')} alt="Goleador" className="w-full h-full object-cover opacity-80" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-bold text-lg text-foreground">{topPlayers.goleador.playerName}</div>
                  <div className="text-sm text-muted-foreground">{topPlayers.goleador.position}</div>
                  <div className="text-xl font-bold text-green-400 mt-2">{topPlayers.goleador.goals} Gols</div>
                </div>
              )}
              {topPlayers.maestroPifador && (
                <div className="flex flex-col items-center text-center bg-muted/50 p-4 rounded-lg">
                  <Badge className="bg-blue-500 text-white mb-2">MAESTRO PIFADOR</Badge>
                  <Avatar className="w-20 h-20 mb-2 border-2 border-blue-500">
                    <AvatarImage src={lastMatchStats?.players.find(p => p.id === topPlayers.maestroPifador.playerId)?.profileImageUrl || getProfileImageByPosition(topPlayers.maestroPifador.position || 'default')} />
                    <AvatarFallback>
                      <img src={getProfileImageByPosition(topPlayers.maestroPifador.position || 'default')} alt="Maestro Pifador" className="w-full h-full object-cover opacity-80" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-bold text-lg text-foreground">{topPlayers.maestroPifador.playerName}</div>
                  <div className="text-sm text-muted-foreground">{topPlayers.maestroPifador.position}</div>
                  <div className="text-xl font-bold text-blue-400 mt-2">{topPlayers.maestroPifador.assists} Assistências</div>
                </div>
              )}
              {topPlayers.muralha && (
                <div className="flex flex-col items-center text-center bg-muted/50 p-4 rounded-lg">
                  <Badge className="bg-purple-500 text-white mb-2">MURALHA</Badge>
                  <Avatar className="w-20 h-20 mb-2 border-2 border-purple-500">
                    <AvatarImage src={lastMatchStats?.players.find(p => p.id === topPlayers.muralha.playerId)?.profileImageUrl || getProfileImageByPosition(topPlayers.muralha.position || 'default')} />
                    <AvatarFallback>
                      <img src={getProfileImageByPosition(topPlayers.muralha.position || 'default')} alt="Muralha" className="w-full h-full object-cover opacity-80" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-bold text-lg text-foreground">{topPlayers.muralha.playerName}</div>
                  <div className="text-sm text-muted-foreground">{topPlayers.muralha.position}</div>
                  <div className="text-xl font-bold text-purple-400 mt-2">{topPlayers.muralha.saves} Defesas</div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Lista de Avaliações Pendentes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {pendingEvaluations.map((evaluation) => (
            <Card key={evaluation.id} className="bg-card/95 backdrop-blur-sm border-border/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={evaluation.player?.profileImageUrl || getProfileImageByPosition(evaluation.player?.position || 'default')} />
                      <AvatarFallback>
                        <img src={getProfileImageByPosition(evaluation.player?.position || 'default')} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg text-foreground">
                        {evaluation.playerName || evaluation.player?.name || 'Nome não disponível'}
                      </CardTitle>
                      <CardDescription>
                        {evaluation.playerPosition || evaluation.player?.position || 'Posição não definida'}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-orange-400 border-orange-400">
                    <Clock className="w-3 h-3 mr-1" />
                    Pendente
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Estatísticas Próprias */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-yellow-400">
                    <BarChart3 className="w-4 h-4" />
                    <h4 className="font-semibold">Estatísticas Declaradas</h4>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-green-400">{evaluation.stats.goals}</div>
                      <div className="text-xs text-muted-foreground">Gols</div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-blue-400">{evaluation.stats.assists}</div>
                      <div className="text-xs text-muted-foreground">Assistências</div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-purple-400">{evaluation.stats.saves}</div>
                      <div className="text-xs text-muted-foreground">Defesas</div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Ações */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => setSelectedEvaluation(evaluation)}
                    variant="outline"
                    className="flex-1 border-border text-foreground hover:bg-accent"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Detalhes
                  </Button>
                  <Button
                    onClick={() => handleEditStats(evaluation)}
                    variant="outline"
                    className="flex-1 border-yellow-500 text-yellow-400 hover:bg-yellow-500/10"
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Editar
                  </Button>
                  <Button
                    onClick={() => handleApprove(evaluation)}
                    className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Aprovar
                  </Button>
                  <Button
                    onClick={() => handleReject(evaluation.id)}
                    variant="destructive"
                    className="flex-1 font-semibold"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Rejeitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Modal de Detalhes */}
        {selectedEvaluation && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="bg-card border-border max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-yellow-400">
                  Detalhes da Avaliação - {selectedEvaluation.playerName || selectedEvaluation.player?.name || 'Nome não disponível'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Estatísticas Detalhadas */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground">Estatísticas Declaradas</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-green-400">{selectedEvaluation.stats.goals}</div>
                      <div className="text-xs text-muted-foreground">Gols Marcados</div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-blue-400">{selectedEvaluation.stats.assists}</div>
                      <div className="text-xs text-muted-foreground">Assistências</div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg text-center">
                      <div className="text-xl font-bold text-purple-400">{selectedEvaluation.stats.saves}</div>
                      <div className="text-xs text-muted-foreground">Defesas/Interceptações</div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Avaliações Recebidas */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground">Avaliações Recebidas</h3>
                  <div className="space-y-3">
                    {selectedEvaluation.ratingsReceived && typeof selectedEvaluation.ratingsReceived === 'object' ? 
                      Object.entries(selectedEvaluation.ratingsReceived).map(([evaluatorId, rating]) => {
                        const evaluator = selectedEvaluation.evaluators?.find(e => e.id === evaluatorId)
                        return (
                          <div key={evaluatorId} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <Avatar className="w-8 h-8">
                                <AvatarImage src={evaluator?.profileImageUrl || getProfileImageByPosition(evaluator?.position || 'default')} />
                                <AvatarFallback>
                                  <img src={getProfileImageByPosition(evaluator?.position || 'default')} alt="Avaliador" className="w-full h-full object-cover opacity-80" />
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-foreground">{evaluator?.name || 'Jogador não identificado'}</span>
                            </div>
                            <div className="text-lg font-bold text-yellow-400">
                              {rating.toFixed(1)}
                            </div>
                          </div>
                        )
                      }) : (
                        <div className="text-center text-muted-foreground py-4">
                          Nenhuma avaliação recebida
                        </div>
                      )
                    }
                  </div>
                  
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-yellow-400">
                      {calculateAverageRating(selectedEvaluation.ratingsReceived)}
                    </div>
                    <div className="text-sm text-muted-foreground">Nota Média Final</div>
                  </div>
                </div>

                {/* Ações */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => setSelectedEvaluation(null)}
                    variant="outline"
                    className="flex-1 border-border text-foreground hover:bg-accent"
                  >
                    Fechar
                  </Button>
                  <Button
                    onClick={() => handleApprove(selectedEvaluation)}
                    className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Aprovar
                  </Button>
                  <Button
                    onClick={() => handleReject(selectedEvaluation.id)}
                    variant="destructive"
                    className="flex-1 font-semibold"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Rejeitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Modal de Edição */}
        {editingEvaluation && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="bg-card border-border max-w-md w-full">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-yellow-400">
                  Editar Estatísticas - {editingEvaluation.playerName || editingEvaluation.player?.name || 'Nome não disponível'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-foreground">Gols</label>
                    <input
                      type="number"
                      min="0"
                      value={editForm.goals}
                      onChange={(e) => handleEditFormChange('goals', e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-input border border-border rounded-md text-foreground"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Assistências</label>
                    <input
                      type="number"
                      min="0"
                      value={editForm.assists}
                      onChange={(e) => handleEditFormChange('assists', e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-input border border-border rounded-md text-foreground"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Defesas</label>
                    <input
                      type="number"
                      min="0"
                      value={editForm.saves}
                      onChange={(e) => handleEditFormChange('saves', e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-input border border-border rounded-md text-foreground"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => setEditingEvaluation(null)}
                    variant="outline"
                    className="flex-1 border-border text-foreground hover:bg-accent"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleSaveEdit}
                    className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold"
                  >
                    Salvar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}




