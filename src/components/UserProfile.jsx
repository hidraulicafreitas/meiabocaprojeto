import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { User, MapPin, Calendar, Trophy, BarChart3, Lock, Camera, AlertCircle } from 'lucide-react'
import { getProfileImageByPosition } from "../lib/playerImages"
import { financeService } from "../lib/firestoreService"
import logo from '../assets/logo.png'

const positions = [
  'Goleiro',
  'Zagueiro',
  'Lateral',
  'Volante',
  'Meia',
  'Atacante'
]

export default function UserProfile({ user, onUpdateProfile, onLogout, onChangePassword }) {
  const [isEditing, setIsEditing] = useState(false)
  const [playerDebt, setPlayerDebt] = useState(0)
  const [formData, setFormData] = useState({
    name: user.name || '',
    birthDate: user.birthDate || '',
    position: user.position || '',
    profileImageUrl: user.profileImageUrl || ''
  })
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordChangeMessage, setPasswordChangeMessage] = useState('')
  const [passwordChangeError, setPasswordChangeError] = useState('')

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const calculateAge = (birthDate) => {
    if (!birthDate) return 0
    const today = new Date()
    const birth = new Date(birthDate)
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    
    return age
  }

  const handleSave = () => {
    onUpdateProfile(formData)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setFormData({
      name: user.name || '',
      birthDate: user.birthDate || '',
      position: user.position || '',
      profileImageUrl: user.profileImageUrl || ''
    })
    setIsEditing(false)
  }

  const handlePasswordChange = async () => {
    setPasswordChangeMessage('')
    setPasswordChangeError('')
    try {
      await onChangePassword(oldPassword, newPassword)
      setPasswordChangeMessage('Senha alterada com sucesso!')
      setOldPassword('')
      setNewPassword('')
    } catch (error) {
      setPasswordChangeError(error.message || 'Erro ao alterar a senha.')
    }
  }

  const userAge = calculateAge(user.birthDate)

  const calculateAverages = () => {
    if (!user.stats || !user.stats.totalGames || user.stats.totalGames === 0) {
      return {
        avgGoals: '0.00',
        avgAssists: '0.00',
        avgSaves: '0.00',
        avgRating: '0.00'
      }
    }

    const games = user.stats.totalGames || 0
    if (games === 0) {
      return {
        avgGoals: '0.00',
        avgAssists: '0.00',
        avgSaves: '0.00',
        avgRating: '5.00' // Nota padrão 5 quando não há jogos
      }
    }

    return {
      avgGoals: (user.stats.totalGoals / games).toFixed(2),
      avgAssists: (user.stats.totalAssists / games).toFixed(2),
      avgSaves: (user.stats.totalSaves / games).toFixed(2),
      avgRating: user.stats.totalRating > 0 ? (user.stats.totalRating / games).toFixed(2) : '5.00' // Nota padrão 5 se não há avaliações
    }
  }

  const averages = calculateAverages()

  // Carregar dívida do jogador
  useEffect(() => {
    const loadDebt = async () => {
      try {
        const debt = await financeService.getPlayerDebt(user.uid || user.id)
        setPlayerDebt(debt)
      } catch (error) {
        console.error("Erro ao carregar dívida:", error)
      }
    }
    loadDebt()
  }, [user.id])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <img src={logo} alt="Meia Boca Fut 7" className="w-16 h-16 object-contain" />
            </div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center gap-2">
              <User className="w-5 h-5" />
              Meu Perfil
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Gerencie suas informações pessoais
            </CardDescription>
            {playerDebt > 0 && (
              <div className="mt-4 bg-red-500/10 border border-red-500/50 rounded-lg p-4 flex items-center justify-between mx-auto max-w-md">
                <div className="flex items-center gap-2 text-red-500">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-semibold">Dívida Pendente</span>
                </div>
                <span className="text-xl font-bold text-red-500">R$ {playerDebt.toFixed(2)}</span>
              </div>
            )}
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Informações Pessoais */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                <User className="w-5 h-5" />
                Informações Pessoais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col items-center space-y-4">
                <Avatar className="w-32 h-32 border-4 border-yellow-400/30">
                  <AvatarImage 
                    src={user.profileImageUrl || getProfileImageByPosition(user.position)} 
                    alt={user.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-muted">
                    <img src={getProfileImageByPosition(user.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                  </AvatarFallback>
                </Avatar>
                
                {isEditing && (
                  <div className="w-full space-y-2">
                    <Label className="text-foreground flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      URL da Foto de Perfil
                    </Label>
                    <Input
                      value={formData.profileImageUrl}
                      onChange={(e) => handleInputChange('profileImageUrl', e.target.value)}
                      className="bg-input border-border text-foreground"
                      placeholder="https://exemplo.com/sua-foto.jpg"
                    />
                    <p className="text-xs text-muted-foreground mt-2 p-2 border border-yellow-500 rounded-md bg-yellow-500/10">
                      ✨ **Personalize seu Perfil!** ✨
                      <br />
                      Faça o upload da sua foto em <a href="https://postimages.org" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-semibold">postimages.org</a>.
                      <br />
                      **Configurações:** NÃO REDIMENSIONAR, SEM PRAZO DE VALIDADE.
                      <br />
                      Após enviar, copie o **LINK DIRETO** (2º campo) e cole aqui.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-foreground">Usuário</Label>
                  <Input value={user.username} disabled className="bg-muted text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">O nome de usuário não pode ser alterado</p>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-foreground">Nome Completo</Label>
                  {isEditing ? (
                    <Input
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className="bg-input border-border text-foreground"
                      placeholder="Digite seu nome completo"
                    />
                  ) : (
                    <Input value={user.name} disabled className="bg-muted text-muted-foreground" />
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label className="text-foreground">Posição</Label>
                  {isEditing ? (
                    <Select 
                      value={formData.position}
                      onValueChange={(value) => handleInputChange('position', value)}
                    >
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione sua posição" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        {positions.map((position) => (
                          <SelectItem key={position} value={position} className="text-foreground hover:bg-accent">
                            {position}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input value={user.position} disabled className="bg-muted text-muted-foreground" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Data de Nascimento
                    </Label>
                    {isEditing ? (
                      <Input
                        type="date"
                        value={formData.birthDate}
                        onChange={(e) => handleInputChange('birthDate', e.target.value)}
                        className="bg-input border-border text-foreground"
                      />
                    ) : (
                      <Input value={user.birthDate || 'Não informado'} disabled className="bg-muted text-muted-foreground" />
                    )}
                    <p className="text-xs text-muted-foreground">{isEditing ? 'Pode ser alterada' : 'Não pode ser alterada'}</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-foreground">Idade</Label>
                    <Input value={`${userAge} anos`} disabled className="bg-muted text-muted-foreground" />
                  </div>
                </div>
              </div>

              <div className="flex justify-center space-x-4 pt-4">
                {isEditing ? (
                  <>
                    <Button onClick={handleSave} className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold">
                      Salvar
                    </Button>
                    <Button onClick={handleCancel} variant="outline" className="border-border text-foreground hover:bg-accent">
                      Cancelar
                    </Button>
                  </>
                ) : (
                  <Button onClick={() => setIsEditing(true)} className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold">
                    Editar Perfil
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Alterar Senha */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Alterar Senha
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="oldPassword" className="text-foreground">Senha Antiga</Label>
                <Input
                  id="oldPassword"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="bg-input border-border text-foreground"
                  placeholder="Digite sua senha antiga"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-foreground">Nova Senha</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-input border-border text-foreground"
                  placeholder="Digite sua nova senha"
                />
              </div>
              {passwordChangeMessage && <p className="text-green-500 text-sm">{passwordChangeMessage}</p>}
              {passwordChangeError && <p className="text-red-500 text-sm">{passwordChangeError}</p>}
              <Button onClick={handlePasswordChange} className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold">
                Alterar Senha
              </Button>
            </CardContent>
          </Card>

          {/* Estatísticas */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                Minhas Estatísticas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Estatísticas Totais */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-blue-400">
                  <BarChart3 className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Estatísticas Totais</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-yellow-400">{user.stats?.totalGames || 0}</div>
                    <div className="text-sm text-muted-foreground">Jogos</div>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-400">{user.stats?.totalGoals || 0}</div>
                    <div className="text-sm text-muted-foreground">Gols</div>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-400">{user.stats?.totalAssists || 0}</div>
                    <div className="text-sm text-muted-foreground">Assistências</div>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-purple-400">{user.stats?.totalSaves || 0}</div>
                    <div className="text-sm text-muted-foreground">Defesas</div>
                  </div>
                </div>
              </div>

              {/* Médias por Jogo */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-orange-400">
                  <BarChart3 className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Médias por Jogo</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-xl font-bold text-green-400">{averages.avgGoals}</div>
                    <div className="text-sm text-muted-foreground">Gols/Jogo</div>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-xl font-bold text-blue-400">{averages.avgAssists}</div>
                    <div className="text-sm text-muted-foreground">Assist./Jogo</div>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg text-center">
                    <div className="text-xl font-bold text-purple-400">{averages.avgSaves}</div>
                    <div className="text-sm text-muted-foreground">Defesas/Jogo</div>
                  </div>

                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}


