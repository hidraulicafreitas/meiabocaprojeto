import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertTriangle, FileText, CheckCircle } from 'lucide-react'
import logo from '../assets/logo.png'

export default function GroupRules({ onAccept, onReject, matchSettings }) {
  const [hasAccepted, setHasAccepted] = useState(false)

  const formatDayTime = () => {
    if (matchSettings?.listOpenDayOfWeek && matchSettings?.listOpenTime) {
      return `${matchSettings.listOpenDayOfWeek.toUpperCase()} ÀS ${matchSettings.listOpenTime}`
    }
    return 'CONFORME CONFIGURAÇÕES'
  }

  const formatPrice = () => {
    if (matchSettings?.matchPrice) {
      return `R$ ${matchSettings.matchPrice.toFixed(2)}`
    }
    return 'VALOR CONFIGURADO'
  }

  const formatGuestListDayTime = () => {
    if (matchSettings?.guestListOpenDayOfWeek && matchSettings?.guestListOpenTime) {
      return `${matchSettings.guestListOpenDayOfWeek.toUpperCase()} ÀS ${matchSettings.guestListOpenTime}`
    }
    return 'DOMINGO'
  }

  const formatMaxPlayers = () => {
    if (matchSettings?.maxPlayers) {
      return `${matchSettings.maxPlayers} JOGADORES`
    }
    return '16 JOGADORES'
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <Card className="w-full max-w-2xl bg-card/95 backdrop-blur-sm border-border/50">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <img src={logo} alt="Meia Boca Fut 7" className="w-20 h-20 object-contain" />
          </div>
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
            <FileText className="w-6 h-6 text-yellow-500" />
            Regras do Grupo
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Leia e aceite as regras para continuar com o cadastro
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <ScrollArea className="h-96 w-full rounded-md border border-border/50 p-4 bg-muted/30">
            <div className="space-y-4 text-foreground">
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-yellow-400 mb-2">📝 REGRAS</h3>
              </div>

              <div className="space-y-3 text-sm leading-relaxed">
                <div className="flex items-start gap-2">
                  <span className="text-green-400 font-bold">•</span>
                  <span><strong>GOLEIRO NÃO PAGA</strong> 🤝</span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-blue-400 font-bold">•</span>
                  <span><strong>LISTA ABRE</strong> <em>{formatDayTime()}</em></span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-red-400 font-bold">•</span>
                  <span><strong>LISTA FECHA COM {formatMaxPlayers()} LINHA</strong> ❌ <em>(EXCETO EVENTOS DO GRUPO)</em></span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-purple-400 font-bold">•</span>
                  <span><strong>PRIORIDADE DA LISTA É PARA MEMBROS DO GRUPO</strong>, convidados de fora serão bem vindos a partir de <strong>{formatGuestListDayTime()}</strong>.</span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-orange-400 font-bold">•</span>
                  <span><strong>SUPLENTES</strong> vão automaticamente para lista <strong>PRINCIPAL</strong> se abrir vaga.</span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-yellow-400 font-bold">•</span>
                  <span>Se alguém da lista faltar o jogo <strong>sem aviso prévio, paga os {formatPrice()}</strong>.</span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-red-500 font-bold">•</span>
                  <span>Quem faltar sem aviso e não pagar, vai pra lista do <strong>DOG</strong> 🐶 e só poderá jogar novamente pagando a dívida com o grupo.</span>
                </div>
              </div>

              <div className="mt-8 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                  <span className="font-bold text-yellow-400">ATENÇÃO</span>
                </div>
                <p className="text-sm">
                  <em><strong>Não é obrigatório</strong>, mas quem puder fazer o pix antes ajuda bastante na organização!</em> 🤝
                </p>
              </div>

              <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <h4 className="font-bold text-blue-400 mb-2">📱 Informações Importantes:</h4>
                <ul className="text-sm space-y-1">
                  <li>• Mantenha seus dados atualizados no perfil</li>
                  <li>• Avise com antecedência se não puder comparecer</li>
                  <li>• Respeite os outros jogadores e as decisões do grupo</li>
                  <li>• Em caso de dúvidas, entre em contato com a administração</li>
                </ul>
              </div>
            </div>
          </ScrollArea>

          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="accept-rules" 
                checked={hasAccepted}
                onCheckedChange={setHasAccepted}
                className="border-border data-[state=checked]:bg-yellow-600 data-[state=checked]:border-yellow-600"
              />
              <label 
                htmlFor="accept-rules" 
                className="text-sm font-medium text-foreground cursor-pointer"
              >
                Li e aceito todas as regras do grupo Meia Boca Fut 7
              </label>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={onReject}
                variant="outline"
                className="flex-1 border-border text-foreground hover:bg-accent"
              >
                Cancelar
              </Button>
              <Button
                onClick={onAccept}
                disabled={!hasAccepted}
                className="flex-1 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Aceitar e Continuar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


