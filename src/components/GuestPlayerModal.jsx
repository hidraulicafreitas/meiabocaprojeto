import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { UserPlus, Clock, AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

export default function GuestPlayerModal({
  isOpen,
  onClose,
  onAddGuest,
  currentUser,
  matchSettings,
  isGuestButtonAvailable
}) {
  const [guestForm, setGuestForm] = useState({
    name: '',
    position: '',
    rating: 5
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const positions = [
    'Goleiro',
    'Zagueiro',
    'Lateral',
    'Volante',
    'Meia',
    'Atacante'
  ]

  const handleInputChange = (field, value) => {
    setGuestForm(prev => ({
      ...prev,
      [field]: value
    }))
    setError('')
  }

  const handleSubmit = async () => {
    // Validações
    if (!guestForm.name.trim()) {
      setError('Nome do jogador é obrigatório')
      return
    }

    if (!guestForm.position) {
      setError('Posição é obrigatória')
      return
    }

    if (guestForm.rating < 0 || guestForm.rating > 10) {
      setError('Nota deve estar entre 0 e 10')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const guestData = {
        name: `${guestForm.name.trim()} (${currentUser?.name || 'Usuário Desconhecido'})`,
        position: guestForm.position,
        rating: parseFloat(guestForm.rating),
        isGuest: true,
        invitedBy: currentUser?.uid || 'unknown',
        invitedByName: currentUser?.name || 'Usuário Desconhecido',
        originalName: guestForm.name.trim(),
        isPaid: guestForm.position === 'Goleiro', // Goleiros não pagam
        joinedAt: Date.now()
      }

      await onAddGuest(guestData)
      
      // Resetar formulário
      setGuestForm({
        name: '',
        position: '',
        rating: 5
      })
      
      onClose()
    } catch (error) {
      setError(error.message || 'Erro ao adicionar jogador convidado')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Removido o getAvailabilityMessage e o condicional isGuestButtonAvailable
  // para que o modal sempre abra quando o botão for clicado.
  // A lógica de disponibilidade do botão agora é controlada no MatchList.

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-green-400 flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Adicionar Jogador Convidado
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label className="text-foreground">Nome do Jogador</Label>
            <Input
              placeholder="Digite o nome do jogador"
              value={guestForm.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className="bg-input border-border text-foreground"
              disabled={isSubmitting}
            />
            <p className="text-xs text-muted-foreground">
              Aparecerá como: {guestForm.name.trim() ? `${guestForm.name.trim()} (${currentUser?.name || 'Usuário Desconhecido'})` : `Nome (${currentUser?.name || 'Usuário Desconhecido'})`}
            </p>
          </div>

          <div className="space-y-2">
            <Label className="text-foreground">Posição</Label>
            <Select 
              value={guestForm.position} 
              onValueChange={(value) => handleInputChange('position', value)}
              disabled={isSubmitting}
            >
              <SelectTrigger className="bg-input border-border text-foreground">
                <SelectValue placeholder="Selecione a posição" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {positions.map(position => (
                  <SelectItem 
                    key={position} 
                    value={position}
                    className="text-foreground hover:bg-accent"
                  >
                    {position}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-foreground">Nota do Jogador (0-10)</Label>
            <Input
              type="number"
              min="0"
              max="10"
              step="0.5"
              placeholder="5.0"
              value={guestForm.rating}
              onChange={(e) => handleInputChange('rating', e.target.value)}
              className="bg-input border-border text-foreground"
              disabled={isSubmitting}
            />
            <p className="text-xs text-muted-foreground">
              Avalie o nível técnico do jogador de 0 a 10
            </p>
          </div>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Importante:</strong> Jogadores convidados não recebem avaliações ao final da partida e suas estatísticas não são salvas permanentemente.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button 
            onClick={onClose} 
            variant="outline" 
            className="border-border text-foreground"
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit}
            className="bg-green-600 hover:bg-green-700 text-white"
            disabled={isSubmitting || !guestForm.name.trim() || !guestForm.position}
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Adicionando...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 mr-2" />
                Adicionar Convidado
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

