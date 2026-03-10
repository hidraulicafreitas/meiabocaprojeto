import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Users, Edit, Save, X, BarChart3, Trophy, Target, Shield, Trash2, KeyRound } from 'lucide-react'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { getProfileImageByPosition } from "../lib/playerImages"
import { userService } from "../lib/firestoreService"

export default function UserManagement({ users: initialUsers = [], onUpdateUserStats, onUpdateUser, onDeleteUser }) {
  const [users, setUsers] = useState(initialUsers)
  const [filteredUsers, setFilteredUsers] = useState(initialUsers)
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [editingStats, setEditingStats] = useState(false)
  const [editingUser, setEditingUser] = useState(false)
  const [statsForm, setStatsForm] = useState({
    totalGames: 0,
    totalGoals: 0,
    totalAssists: 0,
    totalSaves: 0,
    totalWins: 0,
    totalLosses: 0,
    monthlyGames: 0,
    monthlyGoals: 0,
    monthlyAssists: 0,
    monthlySaves: 0,
    monthlyWins: 0,
    monthlyLosses: 0,
    season_2025: { games: 0, goals: 0, assists: 0, saves: 0, wins: 0, losses: 0 },
    season_2026: { games: 0, goals: 0, assists: 0, saves: 0, wins: 0, losses: 0 }
  })
  const [userForm, setUserForm] = useState({
    name: "",
    position: "",
    isAdmin: false,
  })
  const [passwordChangeAdmin, setPasswordChangeAdmin] = useState("")
  const [passwordChangeAdminMessage, setPasswordChangeAdminMessage] = useState("")
  const [passwordChangeAdminError, setPasswordChangeAdminError] = useState("")

  useEffect(() => {
    setUsers(initialUsers)
    setFilteredUsers(initialUsers)
  }, [initialUsers])

  // Filtrar usuários baseado no termo de pesquisa
  useEffect(() => {
    if (!searchTerm) {
      setFilteredUsers(users)
    } else {
      const filtered = users.filter(user => 
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.position?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredUsers(filtered)
    }
  }, [searchTerm, users])

  // Buscar todos os usuários quando o componente é montado
  useEffect(() => {
    const fetchAllUsers = async () => {
      setLoading(true)
      try {
        const allUsers = await userService.getAllUsers()
        setUsers(allUsers)
      } catch (error) {
        console.error('Erro ao buscar todos os usuários:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAllUsers()
  }, [])

  const positions = [
    'Goleiro',
    'Zagueiro',
    'Lateral',
    'Volante',
    'Meia',
    'Atacante'
  ]

  const handleEditStats = (user) => {
    setSelectedUser(user)
    setStatsForm({
      totalGames: user.stats?.totalGames || 0,
      totalGoals: user.stats?.totalGoals || 0,
      totalAssists: user.stats?.totalAssists || 0,
      totalSaves: user.stats?.totalSaves || 0,
      totalWins: user.stats?.totalWins || 0,
      totalLosses: user.stats?.totalLosses || 0,
      monthlyGames: user.stats?.monthlyGames || 0,
      monthlyGoals: user.stats?.monthlyGoals || 0,
      monthlyAssists: user.stats?.monthlyAssists || 0,
      monthlySaves: user.stats?.monthlySaves || 0,
      monthlyWins: user.stats?.monthlyWins || 0,
      monthlyLosses: user.stats?.monthlyLosses || 0,
      season_2025: user.stats?.season_2025 || { games: 0, goals: 0, assists: 0, saves: 0, wins: 0, losses: 0 },
      season_2026: user.stats?.season_2026 || { games: 0, goals: 0, assists: 0, saves: 0, wins: 0, losses: 0 }
    })
    setEditingStats(true)
  }

  const handleSaveStats = () => {
    if (selectedUser) {
      onUpdateUserStats(selectedUser.id, statsForm)
      setEditingStats(false)
      setSelectedUser(null)
    }
  }

  const handleStatsChange = (field, value, season = null) => {
    if (season) {
      const [seasonKey, subField] = field.split('.')
      setStatsForm(prev => ({
        ...prev,
        [seasonKey]: {
          ...prev[seasonKey],
          [subField]: parseFloat(value) || 0
        }
      }))
    } else {
      setStatsForm(prev => ({
        ...prev,
        [field]: parseFloat(value) || 0
      }))
    }
  }

  const handleEditUser = (user) => {
    setSelectedUser(user)
    setUserForm({
      name: user.name || "",
      position: user.position || "",
      isAdmin: user.isAdmin || false,
    })
    setEditingUser(true)
    setPasswordChangeAdmin("")
    setPasswordChangeAdminMessage("")
    setPasswordChangeAdminError("")
  }

  const handleSaveUser = () => {
    if (selectedUser) {
      onUpdateUser(selectedUser.id, userForm)
      setEditingUser(false)
      setSelectedUser(null)
    }
  }

  const handleUserFormChange = (field, value) => {
    setUserForm(prev => ({ ...prev, [field]: value }))
  }

  const handleDeleteUser = (userId) => {
    if (window.confirm("Tem certeza que deseja excluir este usuário? Esta ação é irreversível.")) {
      onDeleteUser(userId)
    }
  }

  const handleToggleCaptain = async (user) => {
    try {
      const updatedUserData = {
        ...user,
        isCaptain: !user.isCaptain
      }
      
      await onUpdateUser(user.id, updatedUserData)
      
      // Atualizar o estado local
      setUsers(prevUsers => 
        prevUsers.map(u => 
          u.id === user.id 
            ? { ...u, isCaptain: !u.isCaptain }
            : u
        )
      )
    } catch (error) {
      console.error('Erro ao alterar status de capitão:', error)
    }
  }

  const handleAdminPasswordChange = async () => {
    setPasswordChangeAdminMessage("")
    setPasswordChangeAdminError("")
    if (!passwordChangeAdmin) {
      setPasswordChangeAdminError("A nova senha não pode estar vazia.")
      return
    }
    try {
      // Esta função é apenas um placeholder. A alteração de senha de outro usuário
      // pelo admin deve ser feita via Cloud Function por segurança.
      // alert("Atenção: A alteração de senha de outro usuário pelo admin deve ser feita via Cloud Function por segurança. Esta é apenas uma simulação.")
      // await adminChangeUserPassword(selectedUser.id, passwordChangeAdmin);
      setPasswordChangeAdminMessage("Solicitação de alteração de senha enviada. Requer Cloud Function para ser efetivada.")
      setPasswordChangeAdmin("")
    } catch (error) {
      setPasswordChangeAdminError(error.message || "Erro ao tentar alterar a senha do usuário.")
    }
  }



  const calculateAverages = (stats) => {
    const games = stats?.totalGames || 1
    return {
      avgGoals: ((stats?.totalGoals || 0) / games).toFixed(2),
      avgAssists: ((stats?.totalAssists || 0) / games).toFixed(2),
      avgSaves: ((stats?.totalSaves || 0) / games).toFixed(2)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-6xl mx-auto">
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Users className="w-6 h-6 text-yellow-500" />
              Gerenciamento de Usuários
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Edite estatísticas e gerencie dados dos jogadores
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Barra de Pesquisa */}
            <div className="mb-6">
              <Input
                type="text"
                placeholder="Pesquisar por nome ou posição..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-md mx-auto"
              />
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="text-yellow-400 text-lg">Carregando usuários...</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredUsers.map((user) => {
                const averages = calculateAverages(user.stats)
                
                return (
                  <Card key={user.id} className="bg-muted/50 border-border/50">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-4">
                        <Avatar className="w-10 h-10 sm:w-12 sm:h-12">
                          <AvatarImage src={user.profileImageUrl || getProfileImageByPosition(user.position)} />
                          <AvatarFallback>
                            <img src={getProfileImageByPosition(user.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-foreground text-sm sm:text-base truncate">{user.name}</div>
                          <div className="text-xs sm:text-sm text-muted-foreground">{user.position}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {user.age} anos
                            </Badge>
                            {user.isAdmin && (
                              <Badge variant="secondary" className="text-xs bg-yellow-600 text-white">
                                ADMIN
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="text-sm font-medium text-yellow-400 flex items-center gap-1">
                          <BarChart3 className="w-4 h-4" />
                          Estatísticas Totais
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Jogos</div>
                            <div className="font-bold text-foreground">{user.stats?.totalGames || 0}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Gols</div>
                            <div className="font-bold text-foreground">{user.stats?.totalGoals || 0}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Assist.</div>
                            <div className="font-bold text-foreground">{user.stats?.totalAssists || 0}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Defesas</div>
                            <div className="font-bold text-foreground">{user.stats?.totalSaves || 0}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Vitórias</div>
                            <div className="font-bold text-green-400">{user.stats?.totalWins || 0}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Derrotas</div>
                            <div className="font-bold text-red-400">{user.stats?.totalLosses || 0}</div>
                          </div>
                        </div>

                        <div className="text-sm font-medium text-blue-400 flex items-center gap-1 mt-3">
                          <Target className="w-4 h-4" />
                          Médias por Jogo
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Gols</div>
                            <div className="font-bold text-foreground">{averages.avgGoals}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Assist.</div>
                            <div className="font-bold text-foreground">{averages.avgAssists}</div>
                          </div>
                          <div className="bg-background/50 p-2 rounded">
                            <div className="text-muted-foreground">Defesas</div>
                            <div className="font-bold text-foreground">{averages.avgSaves}</div>
                          </div>

                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <Button 
                            onClick={() => handleEditUser(user)}
                            className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold text-xs sm:text-sm"
                            size="sm"
                          >
                            <Edit className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">Editar Usuário</span>
                            <span className="sm:hidden">Usuário</span>
                          </Button>
                          <Button 
                            onClick={() => handleEditStats(user)}
                            className="flex-1 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-semibold text-xs sm:text-sm"
                            size="sm"
                          >
                            <BarChart3 className="w-3 h-3 sm:w-4 h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">Editar Estatísticas</span>
                            <span className="sm:hidden">Stats</span>
                          </Button>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            onClick={() => handleToggleCaptain(user)}
                            className={`flex-1 font-semibold text-xs sm:text-sm ${
                              user.isCaptain 
                                ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white' 
                                : 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white'
                            }`}
                            size="sm"
                          >
                            <Shield className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">{user.isCaptain ? 'Remover Capitão' : 'Tornar Capitão'}</span>
                            <span className="sm:hidden">{user.isCaptain ? 'Rem. Cap.' : 'Capitão'}</span>
                          </Button>
                          <Button 
                            onClick={() => handleDeleteUser(user.id)}
                            className="flex-1 bg-destructive hover:bg-destructive/90 text-white font-semibold text-xs sm:text-sm"
                            size="sm"
                          >
                            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">Excluir</span>
                            <span className="sm:hidden">Del</span>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dialog para editar estatísticas */}
        <Dialog open={editingStats} onOpenChange={setEditingStats}>
          <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                Editar Estatísticas - {selectedUser?.name}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Edite as estatísticas totais e mensais do jogador
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Estatísticas Totais */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Trophy className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Estatísticas Totais (Histórico Completo)</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Total de Jogos</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.totalGames}
                      onChange={(e) => handleStatsChange('totalGames', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Total de Gols</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.totalGoals}
                      onChange={(e) => handleStatsChange('totalGoals', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Total de Assistências</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.totalAssists}
                      onChange={(e) => handleStatsChange('totalAssists', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Total de Defesas</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.totalSaves}
                      onChange={(e) => handleStatsChange('totalSaves', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground">Total de Vitórias</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.totalWins}
                      onChange={(e) => handleStatsChange('totalWins', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground">Total de Derrotas</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.totalLosses}
                      onChange={(e) => handleStatsChange('totalLosses', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                </div>
              </div>

              {/* Temporada 2025 */}
              <div className="space-y-4 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-green-400">
                  <Trophy className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Temporada 2025</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Jogos (2025)</Label>
                    <Input type="number" min="0" value={statsForm.season_2025.games} onChange={(e) => handleStatsChange('season_2025.games', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Gols (2025)</Label>
                    <Input type="number" min="0" value={statsForm.season_2025.goals} onChange={(e) => handleStatsChange('season_2025.goals', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Assistências (2025)</Label>
                    <Input type="number" min="0" value={statsForm.season_2025.assists} onChange={(e) => handleStatsChange('season_2025.assists', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Defesas (2025)</Label>
                    <Input type="number" min="0" value={statsForm.season_2025.saves} onChange={(e) => handleStatsChange('season_2025.saves', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Vitórias (2025)</Label>
                    <Input type="number" min="0" value={statsForm.season_2025.wins} onChange={(e) => handleStatsChange('season_2025.wins', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Derrotas (2025)</Label>
                    <Input type="number" min="0" value={statsForm.season_2025.losses} onChange={(e) => handleStatsChange('season_2025.losses', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                </div>
              </div>

              {/* Temporada 2026 */}
              <div className="space-y-4 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Trophy className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Temporada 2026</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Jogos (2026)</Label>
                    <Input type="number" min="0" value={statsForm.season_2026.games} onChange={(e) => handleStatsChange('season_2026.games', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Gols (2026)</Label>
                    <Input type="number" min="0" value={statsForm.season_2026.goals} onChange={(e) => handleStatsChange('season_2026.goals', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Assistências (2026)</Label>
                    <Input type="number" min="0" value={statsForm.season_2026.assists} onChange={(e) => handleStatsChange('season_2026.assists', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Defesas (2026)</Label>
                    <Input type="number" min="0" value={statsForm.season_2026.saves} onChange={(e) => handleStatsChange('season_2026.saves', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Vitórias (2026)</Label>
                    <Input type="number" min="0" value={statsForm.season_2026.wins} onChange={(e) => handleStatsChange('season_2026.wins', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Derrotas (2026)</Label>
                    <Input type="number" min="0" value={statsForm.season_2026.losses} onChange={(e) => handleStatsChange('season_2026.losses', e.target.value, true)} className="bg-input border-border text-foreground" />
                  </div>
                </div>
              </div>

              {/* Estatísticas Mensais */}
              <div className="space-y-4 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-blue-400">
                  <BarChart3 className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Estatísticas do Mês Atual</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Jogos no Mês</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.monthlyGames}
                      onChange={(e) => handleStatsChange('monthlyGames', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Gols no Mês</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.monthlyGoals}
                      onChange={(e) => handleStatsChange('monthlyGoals', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Assistências no Mês</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.monthlyAssists}
                      onChange={(e) => handleStatsChange('monthlyAssists', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Defesas no Mês</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.monthlySaves}
                      onChange={(e) => handleStatsChange('monthlySaves', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground">Vitórias no Mês</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.monthlyWins}
                      onChange={(e) => handleStatsChange('monthlyWins', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground">Derrotas no Mês</Label>
                    <Input
                      type="number"
                      min="0"
                      value={statsForm.monthlyLosses}
                      onChange={(e) => handleStatsChange('monthlyLosses', e.target.value)}
                      className="bg-input border-border text-foreground"
                    />
                  </div>
                </div>
              </div>

              {/* Médias Calculadas */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-semibold text-foreground mb-2">Médias Calculadas (Apenas Leitura)</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Gols/Jogo (Total)</div>
                    <div className="font-bold text-green-400">{calculateAverages(statsForm).avgGoals}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Assist./Jogo (Total)</div>
                    <div className="font-bold text-blue-400">{calculateAverages(statsForm).avgAssists}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Defesas/Jogo (Total)</div>
                    <div className="font-bold text-purple-400">{calculateAverages(statsForm).avgSaves}</div>
                  </div>

                </div>
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button onClick={() => setEditingStats(false)} variant="outline" className="border-border text-foreground hover:bg-accent">
                Cancelar
              </Button>
              <Button onClick={handleSaveStats} className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold">
                Salvar Estatísticas
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog para editar usuário */}
        <Dialog open={editingUser} onOpenChange={setEditingUser}>
          <DialogContent className="bg-card border-border max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
                Editar Usuário - {selectedUser?.name}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Edite as informações do usuário e permissões.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-foreground">Nome Completo</Label>
                <Input
                  value={userForm.name}
                  onChange={(e) => handleUserFormChange('name', e.target.value)}
                  className="bg-input border-border text-foreground"
                  placeholder="Nome completo do usuário"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-foreground">Posição</Label>
                <Select
                  value={userForm.position}
                  onValueChange={(value) => handleUserFormChange('position', value)}
                >
                  <SelectTrigger className="bg-input border-border text-foreground">
                    <SelectValue placeholder="Selecione a posição" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {positions.map((position) => (
                      <SelectItem key={position} value={position} className="text-foreground hover:bg-accent">
                        {position}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="isAdmin"
                  checked={userForm.isAdmin}
                  onCheckedChange={(checked) => handleUserFormChange('isAdmin', checked)}
                />
                <Label htmlFor="isAdmin" className="text-foreground">Administrador</Label>
              </div>

              <div className="space-y-2 mt-6">
                <Label className="text-foreground flex items-center gap-2">
                  <KeyRound className="w-4 h-4" />
                  Alterar Senha (Admin)
                </Label>
                <Input
                  type="password"
                  value={passwordChangeAdmin}
                  onChange={(e) => setPasswordChangeAdmin(e.target.value)}
                  className="bg-input border-border text-foreground"
                  placeholder="Nova senha para o usuário"
                />
                {passwordChangeAdminMessage && <p className="text-green-500 text-sm">{passwordChangeAdminMessage}</p>}
                {passwordChangeAdminError && <p className="text-red-500 text-sm">{passwordChangeAdminError}</p>}
                <Button onClick={handleAdminPasswordChange} className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold">
                  Definir Nova Senha
                </Button>
                <p className="text-xs text-muted-foreground mt-1">
                  Atenção: A alteração de senha de outro usuário pelo admin deve ser feita via Cloud Function por segurança.
                </p>
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button onClick={() => setEditingUser(false)} variant="outline" className="border-border text-foreground hover:bg-accent">
                Cancelar
              </Button>
              <Button onClick={handleSaveUser} className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold">
                Salvar Alterações
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
