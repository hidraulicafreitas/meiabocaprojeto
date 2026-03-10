import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { Star, Target, Users, Save, CheckCircle } from 'lucide-react'
import { getProfileImageByPosition } from "../lib/playerImages"

import { scoreboardService } from '../lib/firestoreService'

export default function PostMatchEvaluation({
  matchPlayers = [],
  currentUser,
  onSubmitEvaluation,
  hasSubmitted = false,
  currentMatchList = null
}) {
  const [myStats, setMyStats] = useState({
    goals: 0,
    assists: 0,
    saves: 0
  })

  const [playerRatings, setPlayerRatings] = useState({})
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)

  // Carregar estatísticas do último jogo finalizado
  useEffect(() => {
    const loadLastMatchStats = async () => {
      try {
        const lastMatchStats = await scoreboardService.getLastMatchStatsForPlayer(currentUser.uid)
        if (lastMatchStats) {
          setMyStats({
            goals: lastMatchStats.goals || 0,
            assists: lastMatchStats.assists || 0,
            saves: lastMatchStats.saves || 0
          })
        }
      } catch (error) {
        console.error('Erro ao carregar estatísticas do último jogo:', error)
      }
    }

    if (currentUser?.uid) {
      loadLastMatchStats()
    }
  }, [currentUser?.uid])

  const handleMyStatsChange = (stat, value) => {
    setMyStats(prev => ({
      ...prev,
      [stat]: parseInt(value) || 0
    }))
  }

  const handleRatingChange = (playerId, rating) => {
    setPlayerRatings(prev => ({
      ...prev,
      [playerId]: rating[0] // Slider returns array
    }))
  }

  const handleSubmit = async () => {
    try {
      const evaluation = {
        playerId: currentUser.uid,
        playerName: currentUser.name,
        stats: myStats,
        ratings: playerRatings,
        matchDate: new Date().toISOString(),
        status: 'pending'
      }
      
      await onSubmitEvaluation(evaluation)
      console.log('Avaliação enviada com sucesso!')
      setShowSuccessMessage(true)
      // Opcional: resetar formulário após sucesso
      setMyStats({ goals: 0, assists: 0, saves: 0 })
      setPlayerRatings({})
    } catch (error) {
      console.error('Erro ao enviar avaliação:', error)
    }
  }

  // Filtrar apenas jogadores da lista principal, excluindo o usuário logado
  const mainListPlayers = currentMatchList?.players || []
  const otherPlayers = mainListPlayers.filter(p => p.id !== currentUser.uid)
  const canSubmit = Object.keys(playerRatings).length === otherPlayers.length

  if (showSuccessMessage) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-500" />
                Avaliação Salva com Sucesso!
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Sua avaliação foi enviada para aprovação do administrador.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    )
  }

  if (hasSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-500" />
                Avaliação Enviada
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Sua avaliação foi enviada com sucesso! Aguarde a aprovação do administrador.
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
        {/* Header */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Star className="w-6 h-6 text-yellow-500" />
              Avaliação Pós-Jogo
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Registre suas estatísticas e avalie os outros jogadores
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Minhas Estatísticas */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                <Target className="w-5 h-5" />
                Minhas Estatísticas
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Registre seu desempenho na partida
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={currentUser?.profileImageUrl || getProfileImageByPosition(currentUser?.position)} />
                  <AvatarFallback>
                    <img src={getProfileImageByPosition(currentUser?.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-semibold text-foreground text-lg">{currentUser?.name}</div>
                  <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                    {currentUser?.position}
                  </Badge>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-foreground">Gols Marcados</Label>
                  <Input
                    type="number"
                    min="0"
                    max="20"
                    value={myStats.goals}
                    onChange={(e) => handleMyStatsChange('goals', e.target.value)}
                    className="bg-input border-border text-foreground"
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-foreground">Assistências</Label>
                  <Input
                    type="number"
                    min="0"
                    max="20"
                    value={myStats.assists}
                    onChange={(e) => handleMyStatsChange('assists', e.target.value)}
                    className="bg-input border-border text-foreground"
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-foreground">Defesas/Interceptações</Label>
                  <Input
                    type="number"
                    min="0"
                    max="50"
                    value={myStats.saves}
                    onChange={(e) => handleMyStatsChange('saves', e.target.value)}
                    className="bg-input border-border text-foreground"
                    placeholder="0"
                  />
                  <p className="text-xs text-muted-foreground">
                    Para goleiros: defesas. Para jogadores de linha: interceptações/desarmes
                  </p>
                </div>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-semibold text-foreground mb-2">Resumo</h4>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-400">{myStats.goals}</div>
                    <div className="text-xs text-muted-foreground">Gols</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-400">{myStats.assists}</div>
                    <div className="text-xs text-muted-foreground">Assistências</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-400">{myStats.saves}</div>
                    <div className="text-xs text-muted-foreground">Defesas</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Avaliação dos Outros Jogadores */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Avaliar Jogadores
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Avalie o desempenho dos outros jogadores (0 a 10)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {otherPlayers.map((player, index) => (
                  <div key={player.id}>
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={player?.profileImageUrl || getProfileImageByPosition(player?.position)} />
                          <AvatarFallback>
                            <img src={getProfileImageByPosition(player?.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-foreground">{player?.name}</div>
                          <div className="text-sm text-muted-foreground">{player?.position}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 min-w-48">
                        <div className="flex-1">
                          <Slider
                            value={[playerRatings[player.id] || 5]}
                            onValueChange={(value) => handleRatingChange(player.id, value)}
                            max={10}
                            min={0}
                            step={0.5}
                            className="w-full"
                          />
                        </div>
                        <div className={`text-lg font-bold min-w-12 text-center px-2 py-1 rounded ${
                          playerRatings[player.id] !== undefined 
                            ? 'bg-green-600 text-white' 
                            : 'bg-gray-600 text-gray-300'
                        }`}>
                          {playerRatings[player.id]?.toFixed(1) || '5.0'}
                        </div>
                      </div>
                    </div>
                    {index < otherPlayers.length - 1 && <Separator className="my-2" />}
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground mb-2">
                  Progresso da Avaliação: {Object.keys(playerRatings).length}/{otherPlayers.length} jogadores avaliados
                </div>
                <div className="w-full bg-background rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-yellow-500 to-yellow-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(Object.keys(playerRatings).length / otherPlayers.length) * 100}%` }}
                  ></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Submit Button */}
        <div className="flex justify-center">
          <Button 
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-semibold px-8 py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-5 h-5 mr-2" />
            Enviar Avaliação
          </Button>
        </div>

        {!canSubmit && (
          <div className="text-center">
            <p className="text-muted-foreground">
              Você precisa avaliar todos os jogadores antes de enviar
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

