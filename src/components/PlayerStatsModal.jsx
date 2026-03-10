import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Trophy, Target, Users, Shield, Calendar, BarChart3 } from 'lucide-react'
import { getProfileImageByPosition } from "../lib/playerImages"

export default function PlayerStatsModal({ player, isOpen, onClose }) {
  if (!player) return null

  // Calcular médias
  const calculateAverages = () => {
    if (!player.stats || !player.stats.totalGames || player.stats.totalGames === 0) {
      return {
        avgGoals: '0.00',
        avgAssists: '0.00',
        avgSaves: '0.00'
      }
    }

    const games = player.stats.totalGames
    return {
      avgGoals: (player.stats.totalGoals / games).toFixed(2),
      avgAssists: (player.stats.totalAssists / games).toFixed(2),
      avgSaves: (player.stats.totalSaves / games).toFixed(2)
    }
  }

  const averages = calculateAverages()

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm sm:max-w-md bg-card/95 backdrop-blur-sm border-border/50 p-4 overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-yellow-500" />
            Estatísticas do Jogador
          </DialogTitle>
          <DialogClose />
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações do Jogador */}
          <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
            <Avatar className="w-20 h-20">
              <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
              <AvatarFallback>
                <img src={getProfileImageByPosition(player.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="text-2xl font-bold text-foreground">{player.name}</div>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                  {player.position}
                </Badge>
                {player.isCaptain && (
                  <Badge variant="outline" className="text-blue-400 border-blue-400">
                    Capitão
                  </Badge>
                )}
                {player.isAdmin && (
                  <Badge variant="outline" className="text-purple-400 border-purple-400">
                    Admin
                  </Badge>
                )}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                @{player.username}
              </div>
            </div>
          </div>

          {/* Estatísticas Totais */}
          <Card className="bg-muted/30">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-yellow-400 mb-4 flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                Estatísticas Totais
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-blue-400">{player.stats?.totalGames || 0}</div>
                  <div className="text-xs text-muted-foreground">Jogos</div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-green-400">{player.stats?.totalGoals || 0}</div>
                  <div className="text-xs text-muted-foreground">Gols</div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-blue-400">{player.stats?.totalAssists || 0}</div>
                  <div className="text-xs text-muted-foreground">Assistências</div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-purple-400">{player.stats?.totalSaves || 0}</div>
                  <div className="text-xs text-muted-foreground">Defesas</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Médias por Jogo */}
          <Card className="bg-muted/30">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-yellow-400 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Médias por Jogo
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-green-400">{averages.avgGoals}</div>
                  <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Target className="w-3 h-3" />
                    Gols/Jogo
                  </div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-blue-400">{averages.avgAssists}</div>
                  <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Users className="w-3 h-3" />
                    Assist./Jogo
                  </div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-purple-400">{averages.avgSaves}</div>
                  <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Shield className="w-3 h-3" />
                    Defesas/Jogo
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Estatísticas Mensais */}
          <Card className="bg-muted/30">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-yellow-400 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Estatísticas do Mês Atual
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-blue-400">{player.stats?.monthlyGames || 0}</div>
                  <div className="text-xs text-muted-foreground">Jogos</div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-green-400">{player.stats?.monthlyGoals || 0}</div>
                  <div className="text-xs text-muted-foreground">Gols</div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-blue-400">{player.stats?.monthlyAssists || 0}</div>
                  <div className="text-xs text-muted-foreground">Assistências</div>
                </div>
                <div className="text-center p-2 bg-background/50 rounded-lg">
                  <div className="text-xl font-bold text-purple-400">{player.stats?.monthlySaves || 0}</div>
                  <div className="text-xs text-muted-foreground">Defesas</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Última Partida */}
          {player.lastMatchStats && (
            <Card className="bg-muted/30">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-yellow-400 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Última Partida
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-background/50 rounded-lg">
                    <div className="text-xl font-bold text-green-400">{player.lastMatchStats.goals || 0}</div>
                    <div className="text-sm text-muted-foreground">Gols</div>
                  </div>
                  <div className="text-center p-3 bg-background/50 rounded-lg">
                    <div className="text-xl font-bold text-blue-400">{player.lastMatchStats.assists || 0}</div>
                    <div className="text-sm text-muted-foreground">Assistências</div>
                  </div>
                  <div className="text-center p-3 bg-background/50 rounded-lg">
                    <div className="text-xl font-bold text-purple-400">{player.lastMatchStats.saves || 0}</div>
                    <div className="text-sm text-muted-foreground">Defesas</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex justify-end mt-4">
          <Button onClick={onClose} className="bg-yellow-600 hover:bg-yellow-700 text-black">
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}


