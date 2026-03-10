import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Trophy, Medal, Award, BarChart3, TrendingUp, Calendar, Target, Users, Share2, Flame, Zap, Star } from 'lucide-react'
import PlayerCard from './PlayerCard'
import { teamStatsService, goalkeeperStatsService } from "../lib/firestoreService"
import PlayerStatsModal from './PlayerStatsModal'
import { getProfileImageByPosition } from "../lib/playerImages"
import TeamStatsEditModal from "./TeamStatsEditModal"
import GoalkeeperStatsEditModal from "./GoalkeeperStatsEditModal"

export default function Ranking({ players = [], period = 'total', currentUser }) {
  const [selectedPeriod, setSelectedPeriod] = useState(new Date().getFullYear().toString())
  const [availableSeasons, setAvailableSeasons] = useState([])

  useEffect(() => {
    const currentYear = new Date().getFullYear()
    const seasons = []
    for (let year = 2025; year <= currentYear; year++) {
      seasons.push(year.toString())
    }
    setAvailableSeasons(seasons)
    
    const defaultSeason = currentYear >= 2026 ? "2026" : "2025"
    if (!seasons.includes(selectedPeriod) && selectedPeriod !== 'total') {
      setSelectedPeriod(defaultSeason)
    }
  }, [])

  const [selectedMetric, setSelectedMetric] = useState('totalGoals')
  const [viewMode, setViewMode] = useState('ranking')
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [teamStats, setTeamStats] = useState({})
  const [isTeamEditModalOpen, setIsTeamEditModalOpen] = useState(false)
  const [editingTeam, setEditingTeam] = useState(null)
  const [goalkeeperStats, setGoalkeeperStats] = useState({})
  const [isGoalkeeperEditModalOpen, setIsGoalkeeperEditModalOpen] = useState(false)
  const [editingGoalkeeper, setEditingGoalkeeper] = useState(null)

  useEffect(() => {
    const fetchTeamStats = async () => {
      const stats = await teamStatsService.getTeamStats()
      setTeamStats(stats)
    }
    fetchTeamStats()

    const unsubscribeGoalkeeperStats = goalkeeperStatsService.onGoalkeeperStatsChange((stats) => {
      setGoalkeeperStats(stats)
    })

    return () => {
      unsubscribeGoalkeeperStats()
    }
  }, [])

  const handlePlayerClick = (player) => {
    setSelectedPlayer(player)
    setIsModalOpen(true)
  }

  const getStatsForPeriod = (player, periodOverride) => {
    const targetPeriod = periodOverride || selectedPeriod
    const seasonKey = `season_${targetPeriod}`
    
    const get2025Stats = (p) => {
      const otherSeasons = Object.keys(p.stats || {}).filter(k => k.startsWith('season_') && k !== 'season_2025');
      const otherSeasonsTotals = otherSeasons.reduce((acc, key) => {
        const s = p.stats[key];
        return {
          games: acc.games + (s.games || 0),
          goals: acc.goals + (s.goals || 0),
          assists: acc.assists + (s.assists || 0),
          saves: acc.saves + (s.saves || 0),
          wins: acc.wins + (s.wins || 0),
          draws: acc.draws + (s.draws || 0),
          losses: acc.losses + (s.losses || 0)
        };
      }, { games: 0, goals: 0, assists: 0, saves: 0, wins: 0, draws: 0, losses: 0 });

      return {
        games: Math.max(0, (p.stats?.totalGames || 0) - otherSeasonsTotals.games),
        goals: Math.max(0, (p.stats?.totalGoals || 0) - otherSeasonsTotals.goals),
        assists: Math.max(0, (p.stats?.totalAssists || 0) - otherSeasonsTotals.assists),
        saves: Math.max(0, (p.stats?.totalSaves || 0) - otherSeasonsTotals.saves),
        wins: Math.max(0, (p.stats?.totalWins || 0) - otherSeasonsTotals.wins),
        draws: Math.max(0, (p.stats?.totalDraws || 0) - otherSeasonsTotals.draws),
        losses: Math.max(0, (p.stats?.totalLosses || 0) - otherSeasonsTotals.losses)
      };
    };

    if (targetPeriod === 'total') {
      return {
        games: player.stats?.totalGames || 0,
        goals: player.stats?.totalGoals || 0,
        assists: player.stats?.totalAssists || 0,
        saves: player.stats?.totalSaves || 0,
        wins: player.stats?.totalWins || 0,
        draws: player.stats?.totalDraws || 0,
        losses: player.stats?.totalLosses || 0
      }
    } else if (targetPeriod === '2025') {
      return get2025Stats(player);
    } else if (player.stats?.[seasonKey]) {
      return {
        games: player.stats[seasonKey].games || 0,
        goals: player.stats[seasonKey].goals || 0,
        assists: player.stats[seasonKey].assists || 0,
        saves: player.stats[seasonKey].saves || 0,
        wins: player.stats[seasonKey].wins || 0,
        draws: player.stats[seasonKey].draws || 0,
        losses: player.stats[seasonKey].losses || 0
      }
    } else {
      return { games: 0, goals: 0, assists: 0, saves: 0, wins: 0, draws: 0, losses: 0 }
    }
  }

  const calculateAverages = (stats) => {
    const games = stats.games || 1
    return {
      avgGoals: (stats.goals / games).toFixed(2),
      avgAssists: (stats.assists / games).toFixed(2),
      avgSaves: (stats.saves / games).toFixed(2)
    }
  }

  const getSortValue = (stats, averages, metricOverride) => {
    const metric = metricOverride || selectedMetric
    switch (metric) {
      case 'goals': return parseFloat(averages.avgGoals)
      case 'assists': return parseFloat(averages.avgAssists)
      case 'saves': return parseFloat(averages.avgSaves)
      case 'totalGoals': return stats.goals
      case 'totalAssists': return stats.assists
      case 'totalSaves': return stats.saves
      case 'wins': return stats.wins
      case 'losses': return stats.losses
      case 'participation': return (stats.goals || 0) + (stats.assists || 0)
      default: return stats.goals
    }
  }

  const prepareRankingData = () => {
    return players
      .filter(player => !player.isGuest)
      .map(player => {
        const stats = getStatsForPeriod(player)
        const averages = calculateAverages(stats)
        return {
          ...player,
          periodStats: stats,
          averages: averages,
          sortValue: getSortValue(stats, averages)
        }
      })
      .sort((a, b) => b.sortValue - a.sortValue)
  }

  const getMetricLabel = (metric) => {
    const m = metric || selectedMetric
    switch (m) {
      case 'goals': return 'Gols por Jogo'
      case 'assists': return 'Assistências por Jogo'
      case 'saves': return 'Defesas por Jogo'
      case 'totalGoals': return 'Total de Gols'
      case 'totalAssists': return 'Total de Assistências'
      case 'totalSaves': return 'Total de Defesas'
      case 'wins': return 'Total de Vitórias'
      case 'losses': return 'Total de Derrotas'
      case 'participation': return 'Participação em Gols'
      default: return 'Total de Gols'
    }
  }

  const getPeriodLabel = () => {
    if (selectedPeriod === 'total') return 'Histórico Total'
    return `Temporada ${selectedPeriod}`
  }

  const handleShareTop5 = (title, top5) => {
    const text = `🔥 *${title} - ${getPeriodLabel()}* 🔥\n\n` + 
      top5.map((p, i) => `${i + 1}º ${p.name} - ${p.value} ${p.unit}`).join('\n') +
      `\n\n📊 Confira no App Meia Boca Fut 7!`;
    
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }

  const Top5Card = ({ title, icon: Icon, color, metric, unit }) => {
    const currentYear = new Date().getFullYear().toString()
    const top5Data = players
      .filter(p => !p.isGuest)
      .map(p => {
        const stats = getStatsForPeriod(p, currentYear)
        return { 
          name: p.name, 
          value: getSortValue(stats, calculateAverages(stats), metric),
          photo: p.profileImageUrl || getProfileImageByPosition(p.position)
        }
      })
      .filter(p => p.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)

    return (
      <Card className="bg-card/95 backdrop-blur-sm border-border/50 overflow-hidden group hover:border-yellow-500/50 transition-all duration-300">
        <CardHeader className={`bg-gradient-to-r ${color} p-4`}>
          <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
            <Icon className="w-5 h-5 animate-pulse" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {top5Data.length > 0 ? top5Data.map((player, index) => (
              <div key={index} className="flex items-center justify-between p-3 hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${index === 0 ? 'bg-yellow-500 text-black' : 'bg-muted text-muted-foreground'}`}>
                    {index + 1}
                  </div>
                  <Avatar className="w-8 h-8 border border-border/50">
                    <AvatarImage src={player.photo} />
                    <AvatarFallback>{player.name[0]}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium text-sm truncate max-w-[120px]">{player.name}</span>
                </div>
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                  {player.value} {unit}
                </Badge>
              </div>
            )) : (
              <div className="p-8 text-center text-muted-foreground text-sm italic">
                Nenhum dado nesta temporada
              </div>
            )}
          </div>
          {top5Data.length > 0 && (
            <Button 
              variant="ghost" 
              className="w-full rounded-none h-10 text-xs gap-2 hover:bg-yellow-500 hover:text-black transition-all"
              onClick={() => handleShareTop5(title, top5Data.map(p => ({...p, unit})))}
            >
              <Share2 className="w-3 h-3" /> Compartilhar TOP 5
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  const rankedPlayers = prepareRankingData()

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-500" />
              Ranking de Jogadores
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Estatísticas e classificações dos jogadores
            </CardDescription>
          </CardHeader>
        </Card>

        {/* TOP 5 Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Top5Card 
            title="TOP 5 MATADORES" 
            icon={Flame} 
            color="from-orange-600 to-red-600" 
            metric="totalGoals" 
            unit="Gols"
          />
          <Top5Card 
            title="TOP 5 PIFADORES" 
            icon={Zap} 
            color="from-blue-600 to-cyan-600" 
            metric="totalAssists" 
            unit="Assists"
          />
          <Top5Card 
            title="TOP 5 ENVOLVIDOS" 
            icon={Star} 
            color="from-yellow-600 to-amber-600" 
            metric="participation" 
            unit="Pts"
          />
        </div>

        {/* Filtros */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Período
                </label>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="bg-background/50 border-border/50">
                    <SelectValue placeholder="Selecione o período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="total">Histórico Total</SelectItem>
                    {availableSeasons.map(season => (
                      <SelectItem key={season} value={season}>Temporada {season}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" /> Métrica Principal
                </label>
                <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                  <SelectTrigger className="bg-background/50 border-border/50">
                    <SelectValue placeholder="Selecione a métrica" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="totalGoals">Total de Gols</SelectItem>
                    <SelectItem value="totalAssists">Total de Assistências</SelectItem>
                    <SelectItem value="participation">Participação em Gols</SelectItem>
                    <SelectItem value="totalSaves">Total de Defesas</SelectItem>
                    <SelectItem value="wins">Total de Vitórias</SelectItem>
                    <SelectItem value="losses">Total de Derrotas</SelectItem>
                    <SelectItem value="goals">Média de Gols/Jogo</SelectItem>
                    <SelectItem value="assists">Média de Assistências/Jogo</SelectItem>
                    <SelectItem value="saves">Média de Defesas/Jogo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Ranking */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2 uppercase tracking-wider">
              <BarChart3 className="w-5 h-5" />
              {getMetricLabel()} - {getPeriodLabel()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {rankedPlayers.map((player, index) => (
                <div 
                  key={player.id}
                  onClick={() => handlePlayerClick(player)}
                  className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50 hover:border-yellow-500/30 hover:bg-muted/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 flex justify-center">
                      {index < 3 ? (
                        <div className="relative">
                          {index === 0 && <Trophy className="w-8 h-8 text-yellow-500" />}
                          {index === 1 && <Medal className="w-8 h-8 text-gray-400" />}
                          {index === 2 && <Award className="w-8 h-8 text-orange-600" />}
                        </div>
                      ) : (
                        <span className="text-lg font-bold text-muted-foreground">{index + 1}</span>
                      )}
                    </div>
                    <Avatar className="w-12 h-12 border-2 border-border/50 group-hover:border-yellow-500/50 transition-colors">
                      <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                      <AvatarFallback>{player.name[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-bold text-lg flex items-center gap-2">
                        {player.name}
                        {player.isSocio && <Badge className="bg-yellow-500 text-black text-[10px] h-4 px-1">SÓCIO</Badge>}
                      </div>
                      <div className="text-sm text-muted-foreground">{player.position}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black text-yellow-400 group-hover:scale-110 transition-transform">
                      {player.sortValue}
                    </div>
                    <div className="text-[10px] text-muted-foreground uppercase font-bold">{getMetricLabel()}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <PlayerStatsModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        player={selectedPlayer}
      />
    </div>
  )
}
