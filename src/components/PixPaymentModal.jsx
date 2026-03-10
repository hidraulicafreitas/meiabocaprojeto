import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { 
  Copy, 
  CheckCircle, 
  DollarSign, 
  Smartphone,
  Info,
  X
} from 'lucide-react'

const PixPaymentModal = ({ 
  isOpen, 
  onClose, 
  playerName, 
  matchPrice, 
  isGoalkeeper = false,
  isWaitingList = false 
}) => {
  const [copied, setCopied] = useState(false)
  const pixKey = '51999199622'

  const handleCopyPix = async () => {
    try {
      await navigator.clipboard.writeText(pixKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Erro ao copiar PIX:', err)
      // Fallback para dispositivos que não suportam clipboard API
      const textArea = document.createElement('textarea')
      textArea.value = pixKey
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (isGoalkeeper) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-sm border-border/50">
          <DialogHeader>
            <DialogTitle className="text-center text-xl bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
              🥅 Bem-vindo à Lista!
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 p-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🥅</span>
              </div>
              
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Olá, {playerName}!
              </h3>
              
              <Badge className="bg-yellow-600 text-black mb-4">
                GOLEIRO NÃO PAGA
              </Badge>
              
              <p className="text-muted-foreground text-sm">
                Como goleiro, você está isento do pagamento da partida. 
                Sua presença já é uma grande contribuição para o jogo!
              </p>
            </div>

            <div className="flex justify-center">
              <Button 
                onClick={onClose}
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Entendido
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-sm border-border/50">
        <DialogHeader>
          <DialogTitle className="text-center text-xl bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
            💰 Pagamento da Partida
          </DialogTitle>
          <DialogDescription className="text-center">
            Olá, <strong>{playerName}</strong>! 
            {isWaitingList ? (
              <span className="block mt-2 text-orange-400 font-semibold">
                ⏳ Você foi adicionado à lista de espera, pois a lista principal está completa.
              </span>
            ) : (
              <span className="block mt-1">Você foi adicionado à lista da partida.</span>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 p-4">
          {/* Valor da Partida */}
          <Card className="bg-muted/50 border-border/30">
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-green-400" />
                <span className="text-sm text-muted-foreground">Valor da Partida</span>
              </div>
              <div className="text-3xl font-bold text-green-400">
                R$ {matchPrice}
              </div>
            </CardContent>
          </Card>

          {/* Informação sobre pagamento */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="text-blue-300 font-medium mb-1">
                  ℹ️ Pagamento não obrigatório
                </p>
                <p className="text-muted-foreground">
                  O pagamento não é obrigatório, mas se puder efetuar já ajuda bastante 
                  na organização da partida! 🤝
                </p>
                {isWaitingList && (
                  <p className="text-orange-300 font-medium mt-2">
                    🔄 Como você está na lista de espera, será automaticamente promovido 
                    para a lista principal se abrir uma vaga!
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Chave PIX */}
          <div className="space-y-3">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Smartphone className="w-5 h-5 text-yellow-400" />
                <span className="text-sm font-medium text-foreground">Chave PIX (Celular)</span>
              </div>
              
              <div className="bg-muted/50 border border-border/30 rounded-lg p-3 mb-3">
                <div className="text-lg font-mono font-bold text-yellow-400 tracking-wider">
                  {pixKey}
                </div>
              </div>
              
              <Button 
                onClick={handleCopyPix}
                className={`w-full ${copied 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black'
                }`}
                disabled={copied}
              >
                {copied ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar Chave PIX
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Instruções */}
          <div className="bg-muted/30 rounded-lg p-3">
            <p className="text-xs text-muted-foreground text-center">
              💡 <strong>Dica:</strong> Abra o app do seu banco, vá em PIX, 
              cole a chave copiada e faça o pagamento de R$ {matchPrice}
            </p>
          </div>

          {/* Botões */}
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="flex-1"
            >
              Pagar Depois
            </Button>
            <Button 
              onClick={onClose}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Entendido
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PixPaymentModal

