import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog"
import {
  Star,
  Calendar,
  Crown,
  Copy,
  Check,
  CreditCard,
  Users
} from "lucide-react"
import { userService, settingsService } from "../lib/firestoreService"
import { getProfileImageByPosition } from "../lib/playerImages"
import MemberManagement from './MemberManagement'

const MembersView = ({ currentUser, users, onUserUpdate, matchSettings }) => {
  const [members, setMembers] = useState([])
  const [showMembershipModal, setShowMembershipModal] = useState(false)
  const [pixKeyCopied, setPixKeyCopied] = useState(false)

  const MAX_MEMBERS = 10 // Limite de sócios ativos

  useEffect(() => {
    if (users && users.length > 0) {
      // Se for admin, mostra todos os sócios (incluindo expirados)
      // Se não for admin, mostra apenas sócios ativos
      const memberUsers = users.filter(user => {
        if (currentUser?.isAdmin) {
          return user.isMember && !user.isGuest
        } else {
          // Para não-admins, mostra apenas sócios ativos (não expirados)
          return user.isMember && !user.isGuest && !isExpired(user.memberExpirationDate)
        }
      })
      
      setMembers(memberUsers)
    }
  }, [users, currentUser])

  const formatDate = (dateString) => {
    if (!dateString) return 'Não definida'
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  const isExpired = (dateString) => {
    if (!dateString) return false
    return new Date(dateString) < new Date()
  }

  const calculateMembershipValue = () => {
    const matchValue = matchSettings?.matchPrice || 20 // Usar matchPrice do matchSettings
    return matchValue * 4
  }

  const copyPixKey = async () => {
    const pixKey = "51999199622" // Chave PIX fixa
    if (pixKey) {
      try {
        await navigator.clipboard.writeText(pixKey)
        setPixKeyCopied(true)
        setTimeout(() => setPixKeyCopied(false), 2000)
      } catch (err) {
        console.error("Erro ao copiar chave PIX:", err)
      }
    }
  }

  // Calcular sócios ativos (não expirados)
  const activeMembersCount = users ? users.filter(user => 
    user.isMember && !user.isGuest && !isExpired(user.memberExpirationDate)
  ).length : 0

  const progressPercentage = (activeMembersCount / MAX_MEMBERS) * 100
  const isFull = activeMembersCount >= MAX_MEMBERS

  // Se for admin, renderiza o componente de gerenciamento completo
  if (currentUser?.isAdmin) {
    return (
      <MemberManagement 
        currentUser={currentUser} 
        users={users} 
        onUserUpdate={onUserUpdate} 
      />
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <Card className="bg-gradient-to-br from-yellow-900/20 via-yellow-800/10 to-amber-900/20 border-yellow-500/30 backdrop-blur-sm mb-6">
          <CardHeader>
            <CardTitle className="text-3xl text-center bg-gradient-to-r from-yellow-300 to-yellow-500 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <Star className="w-8 h-8 text-yellow-400 fill-yellow-400" />
              SÓCIO MEIA BOCA
              <Star className="w-8 h-8 text-yellow-400 fill-yellow-400" />
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Barra de Progresso de Sócios */}
        <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/20 backdrop-blur-sm mb-6">
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-400" />
                  <h3 className="text-lg font-semibold text-foreground">Vagas de Sócios</h3>
                </div>
                <div className="text-sm font-medium text-muted-foreground">
                  {activeMembersCount}/{MAX_MEMBERS}
                </div>
              </div>
              
              <div className="space-y-2">
                <Progress 
                  value={progressPercentage} 
                  className="h-3 bg-muted/50"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0 sócios</span>
                  <span>{MAX_MEMBERS} sócios (limite)</span>
                </div>
              </div>

              {isFull && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-center">
                  <p className="text-red-400 font-medium text-sm">
                    No momento estamos sem vagas disponíveis para novos sócios
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Botão "Quero ser sócio" se o usuário não for sócio e houver vagas */}
        {!currentUser?.isMember && !isFull && (
          <Card className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-green-500/30 backdrop-blur-sm mb-6">
            <CardContent className="p-6 text-center">
              <Star className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-green-400 mb-2">
                Torne-se um Sócio Meia Boca!
              </h3>
              <p className="text-muted-foreground mb-6">
                Desfrute de benefícios exclusivos e apoie o nosso grupo!
              </p>
              <Button
                onClick={() => setShowMembershipModal(true)}
                className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-semibold text-lg px-8 py-3"
              >
                <Star className="w-5 h-5 mr-2" />
                Quero ser Sócio
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Lista de Sócios Ativos */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
              Sócios Ativos ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <div className="text-center py-8">
                <Star className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">Nenhum sócio ativo no momento.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {members.map((member) => (
                  <Card key={member.id} className="bg-gradient-to-r from-yellow-900/10 to-amber-900/10 border border-yellow-500/20">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Avatar className="w-12 h-12 border-2 border-yellow-400">
                          <AvatarImage 
                            src={member.profileImageUrl || getProfileImageByPosition(member.position)} 
                            alt={member.name}
                          />
                          <AvatarFallback>
                            <img src={getProfileImageByPosition(member.position)} alt="Player" className="w-full h-full object-cover opacity-80" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-yellow-400">{member.name}</p>
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                          </div>
                          <Badge variant="outline" className="text-xs mt-1">
                            {member.position}
                          </Badge>
                        </div>
                      </div>
                      
                      {currentUser?.isAdmin && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span>Expira: {formatDate(member.memberExpirationDate)}</span>
                          {isExpired(member.memberExpirationDate) && (
                            <Badge variant="destructive" className="text-xs ml-1">
                              EXPIRADO
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal de Adesão */}
        <Dialog open={showMembershipModal} onOpenChange={setShowMembershipModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-center justify-center">
                <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                Torne-se Sócio Meia Boca
              </DialogTitle>
              <DialogDescription className="text-center">
                Apoie o grupo e desfrute de benefícios exclusivos!
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              {/* Valor */}
              <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <CreditCard className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-muted-foreground">Valor</span>
                </div>
                <div className="text-3xl font-bold text-green-400">
                  R$ {calculateMembershipValue().toFixed(2)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  (Equivalente a 4x o valor da partida)
                </div>
                <div className="text-xs text-yellow-400 font-semibold mt-2">
                  Dá direito a quatro jogos com vaga garantida na lista
                </div>
                <div className="text-xs text-orange-400 font-medium mt-1">
                  O valor deve ser pago antes do quinto jogo para manter o benefício. Caso não renovado, o benefício de Sócio Meia Boca expira automaticamente após a quarta partida.
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-foreground">Benefícios de ser Sócio:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400 flex-shrink-0" />
                    Prioridade na lista de jogadores (a lista já inicia com os sócios ativos)
                  </li>
                  <li className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400 flex-shrink-0" />
                    Apoio ao crescimento do grupo
                  </li>
                </ul>
                <p className="text-xs text-yellow-400 font-semibold mt-2">
                  * Vagas de sócio limitadas a 10 jogadores.
                </p>
              </div>

              {/* Chave PIX */}
              <div className="bg-muted/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Chave PIX (Celular):</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyPixKey}
                    className="h-8"
                  >
                    {pixKeyCopied ? (
                      <>
                        <Check className="w-3 h-3 mr-1" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-1" />
                        Copiar
                      </>
                    )}
                  </Button>
                </div>
                <div className="bg-background/50 p-2 rounded text-sm font-mono break-all">
                  51999199622
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Leonado Freitas - Banco MercadoPago
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowMembershipModal(false)}
              >
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export default MembersView

