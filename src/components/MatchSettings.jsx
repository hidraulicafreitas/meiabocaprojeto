import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Settings, MapPin, Clock, Users, DollarSign, CheckCircle, Star, Shield } from 'lucide-react'
import { matchListService } from "../lib/firestoreService"
import { Switch } from '@/components/ui/switch'

const daysOfWeek = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo'
]

export default function MatchSettings({ matchSettings, onUpdateSettings, users = [] }) {
  const [formData, setFormData] = useState({
    courtName: matchSettings?.courtName || "",
    courtAddress: matchSettings?.courtAddress || "",
    dayOfWeek: matchSettings?.dayOfWeek || "",
    matchTime: matchSettings?.matchTime || "",
    maxPlayers: matchSettings?.maxPlayers || 14,
    maxGoalkeepers: matchSettings?.maxGoalkeepers || 2,
    listOpenTime: matchSettings?.listOpenTime || "",
    listOpenDayOfWeek: matchSettings?.listOpenDayOfWeek || "",
    guestListOpenTime: matchSettings?.guestListOpenTime || "",
    guestListOpenDayOfWeek: matchSettings?.guestListOpenDayOfWeek || "",

    matchPrice: matchSettings?.matchPrice || 0,
    rentPrice: matchSettings?.rentPrice || 0,
    captain1: matchSettings?.captain1 || "",
    captain2: matchSettings?.captain2 || "",
    goalkeeper1: matchSettings?.goalkeeper1 || "",
    goalkeeper2: matchSettings?.goalkeeper2 || "",
    firstPickCaptainId: matchSettings?.firstPickCaptainId || "",
    isListOpenManually: matchSettings?.isListOpenManually || false,
    isGuestListOpenManually: matchSettings?.isGuestListOpenManually || false,
  })

  const [showSuccessMessage, setShowSuccessMessage] = useState(false)

  useEffect(() => {
    setFormData({
      courtName: matchSettings?.courtName || "",
      courtAddress: matchSettings?.courtAddress || "",
      dayOfWeek: matchSettings?.dayOfWeek || "",
      matchTime: matchSettings?.matchTime || "",
      maxPlayers: matchSettings?.maxPlayers || 14,
      maxGoalkeepers: matchSettings?.maxGoalkeepers || 2,
      listOpenTime: matchSettings?.listOpenTime || "",
      listOpenDayOfWeek: matchSettings?.listOpenDayOfWeek || "",
      guestListOpenTime: matchSettings?.guestListOpenTime || "",
      guestListOpenDayOfWeek: matchSettings?.guestListOpenDayOfWeek || "",
      matchPrice: matchSettings?.matchPrice || 0,
      rentPrice: matchSettings?.rentPrice || 0,
      captain1: matchSettings?.captain1 || "",
      captain2: matchSettings?.captain2 || "",
      goalkeeper1: matchSettings?.goalkeeper1 || "",
      goalkeeper2: matchSettings?.goalkeeper2 || "",
      firstPickCaptainId: matchSettings?.firstPickCaptainId || "",
      isListOpenManually: matchSettings?.isListOpenManually || false,
      isGuestListOpenManually: matchSettings?.isGuestListOpenManually || false,
    })
  }, [matchSettings])

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    onUpdateSettings(formData)
    setShowSuccessMessage(true)
    setTimeout(() => setShowSuccessMessage(false), 3000)
  }

  const handleClearList = async () => {
    if (window.confirm("Tem certeza que deseja limpar a lista de jogadores? Apenas administradores permanecerão.")) {
      try {
        await matchListService.clearPlayerList();
        setShowSuccessMessage(true);
        setTimeout(() => setShowSuccessMessage(false), 3000);
        alert("Lista de jogadores limpa com sucesso! Apenas administradores permaneceram.");
      } catch (error) {
        console.error("Erro ao limpar a lista de jogadores:", error);
        alert("Erro ao limpar a lista de jogadores.");
      }
    }
  };

  const handleToggleListManually = async (listType, isOpen) => {
    try {
      const updatedSettings = { ...formData, [listType]: isOpen };
      setFormData(updatedSettings);
      await onUpdateSettings(updatedSettings);
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 3000);
      alert(`Lista ${listType === 'isListOpenManually' ? 'Principal' : 'de Convidados'} ${isOpen ? 'aberta' : 'fechada'} manualmente com sucesso!`);
    } catch (error) {
      console.error(`Erro ao ${isOpen ? 'abrir' : 'fechar'} a lista ${listType === 'isListOpenManually' ? 'Principal' : 'de Convidados'}:`, error);
      alert(`Erro ao ${isOpen ? 'abrir' : 'fechar'} a lista ${listType === 'isListOpenManually' ? 'Principal' : 'de Convidados'}.`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-4xl mx-auto">
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Settings className="w-6 h-6 text-yellow-500" />
              Configurações da Partida
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Configure as informações da partida
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <MapPin className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Local</h3>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Nome da Quadra</Label>
                  <Input 
                    value={formData.courtName} 
                    onChange={(e) => handleInputChange("courtName", e.target.value)}
                    className="bg-input border-border text-foreground" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Endereço</Label>
                  <Textarea 
                    value={formData.courtAddress} 
                    onChange={(e) => handleInputChange("courtAddress", e.target.value)}
                    className="bg-input border-border text-foreground" 
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Clock className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Horários</h3>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Dia da Semana</Label>
                  <Select value={formData.dayOfWeek} onValueChange={(value) => handleInputChange("dayOfWeek", value)}>
                    <SelectTrigger className="bg-input border-border text-foreground">
                      <SelectValue placeholder="Selecione o dia" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      {daysOfWeek.map((day) => (
                        <SelectItem key={day} value={day} className="text-foreground hover:bg-accent">
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Horário da Partida</Label>
                  <Input 
                    type="time"
                    value={formData.matchTime} 
                    onChange={(e) => handleInputChange("matchTime", e.target.value)}
                    className="bg-input border-border text-foreground" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Dia da Semana de Abertura da Lista</Label>
                  <Select value={formData.listOpenDayOfWeek} onValueChange={(value) => handleInputChange("listOpenDayOfWeek", value)}>
                    <SelectTrigger className="bg-input border-border text-foreground">
                      <SelectValue placeholder="Selecione o dia" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      {daysOfWeek.map((day) => (
                        <SelectItem key={day} value={day} className="text-foreground hover:bg-accent">
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Horário de Abertura da Lista</Label>
                  <Input
                    type="time"
                    value={formData.listOpenTime}
                    onChange={(e) => handleInputChange("listOpenTime", e.target.value)}
                    className="bg-input border-border text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Dia da Semana de Abertura da Lista de Convidados</Label>
                  <Select value={formData.guestListOpenDayOfWeek} onValueChange={(value) => handleInputChange("guestListOpenDayOfWeek", value)}>
                    <SelectTrigger className="bg-input border-border text-foreground">
                      <SelectValue placeholder="Selecione o dia" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      {daysOfWeek.map((day) => (
                        <SelectItem key={day} value={day} className="text-foreground hover:bg-accent">
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Horário de Abertura da Lista de Convidados</Label>
                  <Input
                    type="time"
                    value={formData.guestListOpenTime}
                    onChange={(e) => handleInputChange("guestListOpenTime", e.target.value)}
                    className="bg-input border-border text-foreground"
                  />
                </div>

              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Users className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Limites</h3>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Máximo de Jogadores de Linha</Label>
                  <Input
                    type="number"
                    min="10"
                    max="20"
                    value={formData.maxPlayers}
                    onChange={(e) => handleInputChange("maxPlayers", parseInt(e.target.value))}
                    className="bg-input border-border text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Máximo de Goleiros</Label>
                  <Input
                    type="number"
                    min="1"
                    max="4"
                    value={formData.maxGoalkeepers}
                    onChange={(e) => handleInputChange("maxGoalkeepers", parseInt(e.target.value))}
                    className="bg-input border-border text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <DollarSign className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Valor</h3>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Valor do Jogo (R$)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.matchPrice}
                    onChange={(e) => handleInputChange("matchPrice", parseFloat(e.target.value))}
                    placeholder="0.00"
                    className="bg-input border-border text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Valor do Aluguel do Campo (R$)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.rentPrice}
                    onChange={(e) => handleInputChange("rentPrice", parseFloat(e.target.value))}
                    placeholder="0.00"
                    className="bg-input border-border text-foreground"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  * Goleiros não pagam
                </p>
              </div>

              <div className="space-y-4 md:col-span-2">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Users className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Capitães</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Capitão do Time 1</Label>
                    <Select value={formData.captain1} onValueChange={(value) => handleInputChange("captain1", value)}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione o capitão do Time 1" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        {users.filter(user => user.isCaptain).map((captain) => (
                          <SelectItem key={captain.id} value={captain.id} className="text-foreground hover:bg-accent">
                            {captain.name} - {captain.position}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Capitão do Time 2</Label>
                    <Select value={formData.captain2} onValueChange={(value) => handleInputChange("captain2", value)}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione o capitão do Time 2" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        {users.filter(user => user.isCaptain && user.id !== formData.captain1).map((captain) => (
                          <SelectItem key={captain.id} value={captain.id} className="text-foreground hover:bg-accent">
                            {captain.name} - {captain.position}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Primeiro Capitão a Escolher</Label>
                    <Select value={formData.firstPickCaptainId} onValueChange={(value) => handleInputChange("firstPickCaptainId", value)}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione o primeiro capitão" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        {users.filter(user => user.isCaptain).map((captain) => (
                          <SelectItem key={captain.id} value={captain.id} className="text-foreground hover:bg-accent">
                            {captain.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  * Apenas usuários marcados como capitães podem ser selecionados
                </p>
              </div>

              <div className="space-y-4 md:col-span-2">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Shield className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Goleiros Titulares</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Goleiro Titular 1</Label>
                    <Select value={formData.goalkeeper1} onValueChange={(value) => handleInputChange("goalkeeper1", value)}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione o goleiro titular 1" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        {users.filter(user => user.position === 'Goleiro').map((player) => (
                          <SelectItem key={player.id} value={player.id} className="text-foreground hover:bg-accent">
                            {player.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Goleiro Titular 2</Label>
                    <Select value={formData.goalkeeper2} onValueChange={(value) => handleInputChange("goalkeeper2", value)}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione o goleiro titular 2" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        {users.filter(user => user.position === 'Goleiro' && user.id !== formData.goalkeeper1).map((player) => (
                          <SelectItem key={player.id} value={player.id} className="text-foreground hover:bg-accent">
                            {player.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  * Goleiros titulares serão adicionados automaticamente ao redefinir a lista
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2 text-yellow-400">
                <Clock className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Controle Manual de Listas</h3>
              </div>
              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="manual-list-control" className="text-foreground">Controle Manual da Lista Principal</Label>
                <Switch
                  id="manual-list-control"
                  checked={formData.isListOpenManually}
                  onCheckedChange={(checked) => handleToggleListManually('isListOpenManually', checked)}
                />
              </div>
              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="manual-guest-list-control" className="text-foreground">Controle Manual da Lista de Convidados</Label>
                <Switch
                  id="manual-guest-list-control"
                  checked={formData.isGuestListOpenManually}
                  onCheckedChange={(checked) => handleToggleListManually('isGuestListOpenManually', checked)}
                />
              </div>
            </div>

            <div className="flex flex-col items-center pt-6 space-y-4">
              <Button 
                onClick={handleSave}
                className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-semibold px-8"
              >
                Salvar Configurações
              </Button>
              {showSuccessMessage && (
                <div className="bg-green-500/20 text-green-400 px-4 py-2 rounded-md flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Configurações salvas com sucesso!
                </div>
              )}
              <Button 
                onClick={handleClearList}
                className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-semibold px-8 flex items-center gap-2"
              >
                <Star className="w-4 h-4 fill-current" />
                Redefinir Lista de Jogadores
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


