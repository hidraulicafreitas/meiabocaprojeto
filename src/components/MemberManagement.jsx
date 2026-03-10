import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  UserPlus,
  UserMinus,
  Calendar,
  Crown
} from "lucide-react"
import { userService } from "../lib/firestoreService"
import { getProfileImageByPosition } from "../lib/playerImages"

const MemberManagement = ({ currentUser, users, onUserUpdate }) => {
  const [members, setMembers] = useState([])
  const [nonMembers, setNonMembers] = useState([])
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [showRemoveMemberModal, setShowRemoveMemberModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [expirationDate, setExpirationDate] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (users && users.length > 0) {
      const memberUsers = users.filter(user => user.isMember && !user.isGuest)
      const nonMemberUsers = users.filter(user => !user.isMember && !user.isGuest)
      
      setMembers(memberUsers)
      setNonMembers(nonMemberUsers)
    }
  }, [users])

  const handleAddMember = async () => {
    if (!selectedUser || !expirationDate) return

    setLoading(true)
    try {
      await userService.updateMemberStatus(selectedUser.id, true, expirationDate)
      
      // Atualizar o estado local
      setMembers(prev => [...prev, { ...selectedUser, isMember: true, memberExpirationDate: expirationDate }])
      setNonMembers(prev => prev.filter(user => user.id !== selectedUser.id))
      
      // Chamar callback para atualizar o estado no componente pai
      if (onUserUpdate) {
        onUserUpdate()
      }
      
      setShowAddMemberModal(false)
      setSelectedUser(null)
      setExpirationDate('')
    } catch (error) {
      console.error('Erro ao adicionar sócio:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveMember = async () => {
    if (!selectedUser) return

    setLoading(true)
    try {
      await userService.updateMemberStatus(selectedUser.id, false, null)
      
      // Atualizar o estado local
      setNonMembers(prev => [...prev, { ...selectedUser, isMember: false, memberExpirationDate: null }])
      setMembers(prev => prev.filter(user => user.id !== selectedUser.id))
      
      // Chamar callback para atualizar o estado no componente pai
      if (onUserUpdate) {
        onUserUpdate()
      }
      
      setShowRemoveMemberModal(false)
      setSelectedUser(null)
    } catch (error) {
      console.error('Erro ao remover sócio:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Não definida'
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  const isExpired = (dateString) => {
    if (!dateString) return false
    return new Date(dateString) < new Date()
  }

  if (!currentUser?.isAdmin) {
    return (
      <div className="p-6 space-y-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-8 text-center">
              <Crown className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Acesso Restrito
              </h2>
              <p className="text-muted-foreground">
                Apenas administradores podem acessar o gerenciamento de sócios.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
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

        {/* Lista de Sócios */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50 mb-6">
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
                <p className="text-muted-foreground">Nenhum sócio cadastrado ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div key={member.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-yellow-900/10 to-amber-900/10 rounded-lg border border-yellow-500/20">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-12 h-12 border-2 border-yellow-400">
                        <AvatarImage 
                          src={member.profileImageUrl || getProfileImageByPosition(member.position)} 
                          alt={member.name}
                        />
                        <AvatarFallback>
                          <img src={getProfileImageByPosition(member.position)} alt="Player" className="w-full h-full object-cover opacity-80" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-yellow-400">{member.name}</p>
                          <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {member.position}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            <span>Expira: {formatDate(member.memberExpirationDate)}</span>
                            {isExpired(member.memberExpirationDate) && (
                              <Badge variant="destructive" className="text-xs ml-1">
                                EXPIRADO
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        setSelectedUser(member)
                        setShowRemoveMemberModal(true)
                      }}
                    >
                      <UserMinus className="w-4 h-4 mr-2" />
                      Remover Sócio
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lista de Usuários Não-Sócios */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-400" />
              Usuários Disponíveis ({nonMembers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {nonMembers.length === 0 ? (
              <div className="text-center py-8">
                <UserPlus className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">Todos os usuários já são sócios.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {nonMembers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage 
                          src={user.profileImageUrl || getProfileImageByPosition(user.position)} 
                          alt={user.name}
                        />
                        <AvatarFallback>
                          <img src={getProfileImageByPosition(user.position)} alt="Player" className="w-full h-full object-cover opacity-80" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground">{user.name}</p>
                        <Badge variant="outline" className="text-xs mt-1">
                          {user.position}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700"
                      onClick={() => {
                        setSelectedUser(user)
                        setShowAddMemberModal(true)
                      }}
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Tornar Sócio
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal para Adicionar Sócio */}
        <Dialog open={showAddMemberModal} onOpenChange={setShowAddMemberModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                Tornar Sócio
              </DialogTitle>
              <DialogDescription>
                Defina a data de expiração do status de sócio para {selectedUser?.name}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="expiration-date">Data de Expiração</Label>
                <Input
                  id="expiration-date"
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddMemberModal(false)
                  setSelectedUser(null)
                  setExpirationDate('')
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleAddMember}
                disabled={!expirationDate || loading}
                className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700"
              >
                <Star className="w-4 h-4 mr-2" />
                {loading ? 'Processando...' : 'Confirmar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal para Remover Sócio */}
        <Dialog open={showRemoveMemberModal} onOpenChange={setShowRemoveMemberModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserMinus className="w-5 h-5 text-red-400" />
                Remover Sócio
              </DialogTitle>
              <DialogDescription>
                Tem certeza que deseja remover o status de sócio de {selectedUser?.name}?
                Esta ação não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowRemoveMemberModal(false)
                  setSelectedUser(null)
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={handleRemoveMember}
                disabled={loading}
              >
                <UserMinus className="w-4 h-4 mr-2" />
                {loading ? 'Processando...' : 'Remover Sócio'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export default MemberManagement

