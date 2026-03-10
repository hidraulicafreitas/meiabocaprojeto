import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog"
import {
  Users,
  Clock,
  MapPin,
  UserPlus,
  UserMinus,
  Share2,
  CheckCircle,
  Circle,
  DollarSign,
  UserCog,
  AlertCircle
} from "lucide-react"
import PixPaymentModal from "./PixPaymentModal"
import GuestPlayerModal from "./GuestPlayerModal"
import UserManagementModal from "./UserManagementModal"
import { getProfileImageByPosition } from "../lib/playerImages"
import { matchListService, financeService, settingsService, userService } from "../lib/firestoreService"

const MatchList = ({
  players,
  waitingList,
  currentUser,
  matchSettings,
  isAdmin,
  onJoinMatch,
  onLeaveMatch,
  onTogglePayment,
  onShareWhatsApp,
  currentMatchList
}) => {
  const mainList = currentMatchList?.players || []
  const waitList = currentMatchList?.waitingList || []
  
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 60000); // Atualiza a cada minuto
    return () => clearInterval(interval);
  }, []);

  const getBrasiliaTime = (date) => {
    const offset = -3; // GMT-3
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * offset));
  };
  const isListOpen = matchSettings.isListOpenManually;

  useEffect(() => {
    console.log("MatchList recebeu currentMatchList:", currentMatchList)
    console.log("Lista principal:", mainList)
    console.log("Lista de espera:", waitList)
    console.log("isListOpen (calculado):", isListOpen)
  }, [currentMatchList, mainList, waitList, isListOpen, matchSettings.isListOpenManually, matchSettings.isGuestListOpenManually])

  // Adicionar useEffect para reagir às mudanças em matchSettings
  useEffect(() => {
    console.log("MatchList - matchSettings atualizado:", matchSettings)
    console.log("MatchList - isListOpenManually:", matchSettings.isListOpenManually)
    console.log("MatchList - isGuestListOpenManually:", matchSettings.isGuestListOpenManually)
  }, [matchSettings])
  
  const [showPixModal, setShowPixModal] = useState(false)
  const [pixModalPlayer, setPixModalPlayer] = useState(null)
  const [showRemovalMessage, setShowRemovalMessage] = useState(false)
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)
  const [confirmationData, setConfirmationData] = useState(null)
  const [newPlayerInfo, setNewPlayerInfo] = useState(null)
  const [showGuestModal, setShowGuestModal] = useState(false)
  const [showUserManagementModal, setShowUserManagementModal] = useState(false);
  const [showLeaveConfirmationModal, setShowLeaveConfirmationModal] = useState(false);
  const [leavingPlayer, setLeavingPlayer] = useState(null);
  const [promotedPlayer, setPromotedPlayer] = useState(null);
  const [showFullScreenMessage, setShowFullScreenMessage] = useState(false);
  const [countdown, setCountdown] = useState(5);

  // Modificação: O botão de convidados agora respeita apenas o controle manual
  const isGuestButtonAvailable = matchSettings.isGuestListOpenManually || false;

  // Função para extrair apenas o primeiro nome
  const getFirstName = (fullName) => {
    return fullName ? fullName.split(' ')[0] : '';
  };

  const handleJoinMatch = async () => {
    try {
      const isGoalkeeper = currentUser.position === 'Goleiro';
      
      // Adiciona o usuário à lista imediatamente
      await onJoinMatch(currentUser.id, currentUser);

      // Verifica se o modal PIX deve ser exibido APÓS o usuário entrar na lista principal
      // (ou seja, se não for goleiro e o preço da partida for maior que 0)
      const linePlayersCount = mainList.filter(p => p.position !== 'Goleiro').length;
      const goalkeepersCount = mainList.filter(p => p.position === 'Goleiro').length;

      const willBeInWaitingList = 
        (isGoalkeeper && goalkeepersCount >= (matchSettings.maxGoalkeepers || 2)) ||
        (!isGoalkeeper && linePlayersCount >= (matchSettings.maxPlayers || 16));

      if (!willBeInWaitingList && !isGoalkeeper && matchSettings.matchPrice > 0) {
        setPixModalPlayer({
          name: currentUser.name,
          isGoalkeeper: false,
          isWaitingList: false
        });
        setShowPixModal(true);
      }
    } catch (error) {
      console.error('Erro ao entrar na lista:', error);
    }
  };

  const handleConfirmJoin = async () => {
    try {
      setShowConfirmationModal(false);
      
      // Adiciona o usuário à lista imediatamente
      await onJoinMatch(currentUser.id, currentUser);

      // Verifica se o modal PIX deve ser exibido APÓS o usuário entrar na lista principal
      // (ou seja, se não for goleiro e o preço da partida for maior que 0)
      const isGoalkeeper = currentUser.position === 'Goleiro';
      const linePlayersCount = mainList.filter(p => p.position !== 'Goleiro').length;
      const goalkeepersCount = mainList.filter(p => p.position === 'Goleiro').length;

      const willBeInWaitingList = 
        (isGoalkeeper && goalkeepersCount >= (matchSettings.maxGoalkeepers || 2)) ||
        (!isGoalkeeper && linePlayersCount >= (matchSettings.maxPlayers || 16));

      if (!willBeInWaitingList && !isGoalkeeper && matchSettings.matchPrice > 0) {
        setPixModalPlayer({
          name: currentUser.name,
          isGoalkeeper: false,
          isWaitingList: false
        });
        setShowPixModal(true);
      }
    } catch (error) {
      console.error('Erro ao confirmar entrada:', error);
    }
  };

  const handleLeaveMatchClick = async () => {
    setLeavingPlayer(currentUser);
    setShowLeaveConfirmationModal(true);
  };

  const handleConfirmLeave = async () => {
    try {
      const result = await onLeaveMatch(currentUser.id);
      setPromotedPlayer(result?.promotedPlayer || null);
      setShowLeaveConfirmationModal(false);
      // Garantir que o contador seja reiniciado para 5 antes de mostrar a tela cheia
      setCountdown(5);
      // Pequeno timeout para garantir que o estado seja atualizado antes de mostrar a tela
      setTimeout(() => {
        setShowFullScreenMessage(true);
      }, 100);
    } catch (error) {
      console.error('Erro ao sair da lista:', error);
    }
  };

  // useEffect para controlar o timer do contador
  useEffect(() => {
    let interval;
    if (showFullScreenMessage && countdown > 0) {
      interval = setInterval(() => {
        setCountdown(prev => {
          console.log('Countdown atual:', prev);
          return prev - 1;
        });
      }, 1000);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [showFullScreenMessage]);

  // useEffect separado para detectar quando countdown chega a 0
  useEffect(() => {
    if (showFullScreenMessage && countdown === 0) {
      console.log('Countdown chegou a 0, redirecionando...');
      // Usar a mesma função do botão de compartilhar WhatsApp
      setShowFullScreenMessage(false);
      handleShareWhatsApp(currentUser?.name, promotedPlayer);
    }
  }, [countdown, showFullScreenMessage, currentUser, promotedPlayer]);

  const handleTogglePayment = async (playerId) => {
    try {
      await onTogglePayment(playerId)
    } catch (error) {
      console.error('Erro ao alterar status de pagamento:', error)
    }
  }

  const handleMarkDebt = async (player) => {
    if (window.confirm(`Deseja lançar uma dívida no valor da taxa (R$ ${matchSettings.matchPrice}) para ${player.name}?`)) {
      try {
        await financeService.addDebt({
          playerId: player.id,
          playerName: player.name,
          amount: parseFloat(matchSettings.matchPrice),
          description: `Dívida de jogo - ${new Date().toLocaleDateString('pt-BR')}`,
          date: new Date().toISOString().split('T')[0]
        })
        alert(`Dívida lançada com sucesso para ${player.name}!`)
      } catch (error) {
        console.error("Erro ao lançar dívida:", error)
        alert("Erro ao lançar dívida.")
      }
    }
  }

  const handleAddGuest = async (guestData) => {
    try {
      const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      const cleanGuestData = {
        id: guestId,
        name: guestData.name,
        position: guestData.position,
        isGuest: true,
        invitedBy: currentUser.uid,
        invitedByName: currentUser.name,
        isPaid: false,
        isAdmin: false,
        joinedAt: guestData.joinedAt
      }

      await matchListService.addPlayerToList(guestId, cleanGuestData)
      
      console.log('Jogador convidado adicionado com sucesso:', cleanGuestData.name)
    } catch (error) {
      console.error('Erro ao adicionar jogador convidado:', error)
      throw error
    }
  }

  const handleRemoveGuest = async (guestId) => {
    try {
      if (window.confirm('Tem certeza que deseja remover este jogador convidado?')) {
        await matchListService.removePlayerFromList(guestId)
        console.log('Jogador convidado removido com sucesso')
      }
    } catch (error) {
      console.error('Erro ao remover jogador convidado:', error)
    }
  }

  const generateWhatsAppMessage = (leavingPlayerName, promotedPlayer) => {
    const linePlayersCount = mainList.filter(p => p.position !== 'Goleiro').length
    const goalkeepersCount = mainList.filter(p => p.position === 'Goleiro').length
    const totalPlayersCount = linePlayersCount + goalkeepersCount
    const maxTotalPlayers = (matchSettings.maxPlayers || 14) + (matchSettings.maxGoalkeepers || 2)
    
    let substitutionMessage = '';

    if (leavingPlayerName && promotedPlayer) {
      substitutionMessage = `Estou retirando meu nome da lista, segue abaixo lista atualizada\n🔄 *SUBSTITUIÇÃO:* ${leavingPlayerName} ➡️ ${promotedPlayer.name} ${promotedPlayer.isGuest ? '(Convidado)' : ''} ✅\n\n`;
    } else if (leavingPlayerName) {
      substitutionMessage = `Estou retirando meu nome da lista, segue abaixo lista atualizada\n🔄 *SAÍDA:* ${leavingPlayerName} ❌\n\n`;
    }

    // Verificar se a lista está fechada
    let listStatusMessage = '';
    if (totalPlayersCount >= maxTotalPlayers) {
      listStatusMessage = `❌❌❌ *LISTA FECHADA* ❌❌❌\n\n`;
    }

    const message = `${listStatusMessage}${substitutionMessage}🏆 *LISTA MEIA BOCA FUT 7* 🏆\n\n📅 *${matchSettings.dayOfWeek}* às *${matchSettings.matchTime}*\n📍 *${matchSettings.courtName}* - ${matchSettings.courtAddress}\n💰 *Valor:* R$ ${matchSettings.matchPrice}\n\n⚽ *LISTA PRINCIPAL* (${totalPlayersCount}/${maxTotalPlayers}):\n${mainList.map((player, index) => 
  `${index + 1}. ${player.name}${player.isMember ? ' ⭐' : (player.position === 'Goleiro' ? '🥅 FREE' : (player.isPaid ? '✅💰' : '⏳'))}`
).join('\n')}\n\n${waitList.length > 0 ? `\n🔄 *SUPLENTES* (${waitList.length}):\n${waitList.map((player, index) => 
  `${index + 1}. ${player.name}${player.isMember ? ' ⭐' : (player.position === 'Goleiro' ? '🥅 FREE' : (player.isPaid ? '✅💰' : '⏳'))}`
).join('\n')}\n` : ''}\n\n📝 *REGRAS:*\n• GOLEIRO NÃO PAGA 🤝\n• LISTA FECHA COM ${matchSettings.maxPlayers} JOGADORES LINHA ❌\n• SUPLENTES vão automaticamente para lista PRINCIPAL se abrir vaga\n• Quem faltar sem aviso paga R$ ${matchSettings.matchPrice} 💸\n\n💳 *CHAVE PIX:* 51999199622\n\n❕ *ATENÇÃO* ❕\n_Não é obrigatório, mas quem puder fazer o pix antes ajuda bastante na organização!_ 🤝\n\nACESSE https://meiabocafut07.netlify.app PARA CONFIRMAR SUA PRESENÇA`

    return encodeURIComponent(message)
  }

  const handleShareWhatsApp = (leavingPlayerName, promotedPlayer) => {
    const message = generateWhatsAppMessage(leavingPlayerName, promotedPlayer)
    window.location.href = `https://wa.me/?text=${message}`
  }

  const isUserInMatch = mainList.some(player => player.id === currentUser.id) || 
                       waitList.some(player => player.id === currentUser.id)

  if (!isListOpen) {
    return (
      <div className="p-6 space-y-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-8 text-center">
              <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Lista Fechada
              </h2>
              <p className="text-muted-foreground mb-4">
                A lista para a próxima partida ainda não foi aberta.
              </p>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Próxima abertura:</strong> {matchSettings.listOpenDayOfWeek} às {matchSettings.listOpenTime}
                </p>
                {matchSettings.guestListOpenDayOfWeek && matchSettings.guestListOpenTime && (
                  <p className="text-sm text-muted-foreground">
                    <strong>Abertura para Convidados:</strong> {matchSettings.guestListOpenDayOfWeek} às {matchSettings.guestListOpenTime}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  <strong>Partida:</strong> {matchSettings.dayOfWeek} às {matchSettings.matchTime}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="max-w-4xl mx-auto">
        <Card className="bg-card/95 backdrop-blur-sm border-border/50 mb-6">
          <CardHeader>
            <CardTitle className="text-2xl text-center bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
              Lista da Partida
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                <div>
                  <p className="text-sm text-muted-foreground">Data e Hora</p>
                  <p className="font-semibold text-sm md:text-base">{matchSettings.dayOfWeek} às {matchSettings.matchTime}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-green-400" />
                <div>
                  <p className="text-sm text-muted-foreground">Local</p>
                  <p className="font-semibold text-sm md:text-base">{matchSettings.courtName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-yellow-400" />
                <div>
                  <p className="text-sm text-muted-foreground">Valor</p>
                  <p className="font-semibold text-sm md:text-base">R$ {matchSettings.matchPrice}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {!isUserInMatch ? (
                <Button 
                  onClick={handleJoinMatch}
                  className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 w-full sm:w-auto"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Entrar na Lista
                </Button>
              ) : (
                <Button
                  onClick={handleLeaveMatchClick}
                  variant="destructive"
                  className="w-full sm:w-auto"
                >
                  <UserMinus className="w-4 h-4 mr-2" />
                  Sair da Lista
                </Button>
              )}

              <Button 
                onClick={() => setShowGuestModal(true)}
                disabled={!matchSettings.isGuestListOpenManually}
                className="w-full sm:w-auto bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Adicionar Convidado</span>
                <span className="sm:hidden">Convidado</span>
              </Button>
              
              <Button 
                onClick={() => handleShareWhatsApp(leavingPlayer?.name, promotedPlayer)}
                className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 w-full sm:w-auto"
              >
                <Share2 className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Compartilhar no WhatsApp</span>
                <span className="sm:hidden">WhatsApp</span>
              </Button>

              {(isAdmin || currentUser?.isAdmin) && (
                <Button 
                onClick={() => setShowUserManagementModal(true)}
                className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 w-full sm:w-auto"
              >
                <UserCog className="w-4 h-4 mr-2" />
                Adicionar Jogadores
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <UserManagementModal
        isOpen={showUserManagementModal}
        onClose={() => setShowUserManagementModal(false)}
        matchListService={matchListService}
        userService={userService}
        mainList={mainList}
        waitingList={waitList}
      />

      {/* Lista Principal */}
      <Card className="bg-card/95 backdrop-blur-sm border-border/50 mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            Lista Principal ({mainList.length}/{(matchSettings.maxPlayers || 14) + (matchSettings.maxGoalkeepers || 2)})
          </CardTitle>
        </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {mainList.map((player, index) => (
                <div key={player.id} className={`flex items-center gap-2 p-2 rounded-lg ${player.isMember ? 'bg-gradient-to-r from-yellow-900/30 to-yellow-800/20 border border-yellow-500' : 'bg-secondary/50'} ${!player.isMember && player.isPaid ? 'border-green-500' : !player.isMember ? 'border-red-500' : ''}`}>
                  <span className="text-sm font-bold text-muted-foreground w-5 flex-shrink-0">
                    {index + 1}
                  </span>
                  <Avatar className={`h-8 w-8 border-2 ${player.isMember ? 'border-yellow-500' : 'border-primary'}`}>
                    <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                    <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 pr-2">
                    <p className={`text-sm font-medium truncate ${player.isMember ? 'text-yellow-400 font-bold' : 'text-foreground'}`}>{getFirstName(player.name)}</p>
                    {player.isGuest && (
                      <p className="text-[0.65rem] text-muted-foreground truncate">
                        Convidado por:<br />{player.invitedByName}
                      </p>
                    )}
                    <Badge variant="outline" className="text-xs mt-1">
                      {player.position}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    {(isAdmin || currentUser?.isAdmin) ? (
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 items-center">
                        {player.position === 'Goleiro' ? (
                          <span className="text-xs font-medium text-green-500 bg-green-100 px-2 py-1 rounded text-center">FREE</span>
                        ) : player.isMember ? (
                          <span className="text-yellow-500 text-center text-lg">⭐</span>
                        ) : (
                            <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handleTogglePayment(player.id)}
                            className={`h-6 w-6 rounded-lg font-semibold sm:w-auto sm:h-10 sm:px-4 sm:size-lg ${player.isPaid ? 'bg-green-500/20 border-green-500 text-green-500 hover:bg-green-500/30' : 'bg-red-500/20 border-red-500 text-red-500 hover:bg-red-500/30'}`}
                          >
                            {player.isPaid ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleMarkDebt(player)}
                          className="h-6 w-6 rounded-lg font-semibold sm:w-auto sm:h-10 sm:px-4 sm:size-lg border-amber-500 text-amber-500 hover:bg-amber-500/10"
                          title="Marcar em dívida"
                        >
                          <AlertCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => handleRemoveGuest(player.id)}
                          className="h-6 w-6 rounded-lg font-semibold sm:w-auto sm:h-10 sm:px-4 sm:size-lg"
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        {player.position === 'Goleiro' ? (
                          <span className="text-xs font-medium text-green-500 bg-green-100 px-2 py-1 rounded">FREE</span>
                        ) : player.isMember ? (
                          <span className="text-yellow-500 text-lg">⭐</span>
                        ) : (
                          <span className={`${player.isPaid ? 'text-green-500' : 'text-red-500'}`}>
                            {player.isPaid ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Lista de Espera */}
        {waitList.length > 0 && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-orange-400" />
                Lista de Espera ({waitList.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {waitList.map((player, index) => (
                  <div key={player.id} className={`flex items-center gap-2 p-2 rounded-lg ${player.isMember ? 'bg-gradient-to-r from-yellow-900/30 to-yellow-800/20 border border-yellow-500' : 'bg-secondary/50'}`}>
                    <span className="text-sm font-bold text-muted-foreground w-5 flex-shrink-0">
                      {index + 1}
                    </span>
                    <Avatar className={`h-8 w-8 border-2 ${player.isMember ? 'border-yellow-500' : 'border-primary'}`}>
                      <AvatarImage src={player.profileImageUrl || getProfileImageByPosition(player.position)} />
                      <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  <div className="flex-1 min-w-0 pr-2">
                    <p className={`text-sm font-medium truncate ${player.isMember ? 'text-yellow-400 font-bold' : 'text-foreground'}`}>{getFirstName(player.name)}</p>
                    {player.isGuest && (
                      <p className="text-[0.65rem] text-muted-foreground truncate">
                        Convidado por:<br />{player.invitedByName}
                      </p>
                    )}
                    <Badge variant="outline" className="text-xs mt-1">
                      {player.position}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    {(isAdmin || currentUser?.isAdmin) ? (
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 items-center">
                        {player.position === 'Goleiro' ? (
                          <span className="text-xs font-medium text-green-500 bg-green-100 px-2 py-1 rounded text-center">FREE</span>
                        ) : player.isMember ? (
                          <span className="text-yellow-500 text-center text-lg">⭐</span>
                        ) : (
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handleTogglePayment(player.id)}
                            className={`h-6 w-6 rounded-lg font-semibold sm:w-auto sm:h-10 sm:px-4 sm:size-lg ${player.isPaid ? 'bg-green-500/20 border-green-500 text-green-500 hover:bg-green-500/30' : 'bg-red-500/20 border-red-500 text-red-500 hover:bg-red-500/30'}`}
                          >
                            {player.isPaid ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleMarkDebt(player)}
                          className="h-6 w-6 rounded-lg font-semibold sm:w-auto sm:h-10 sm:px-4 sm:size-lg border-amber-500 text-amber-500 hover:bg-amber-500/10"
                          title="Marcar em dívida"
                        >
                          <AlertCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => handleRemoveGuest(player.id)}
                          className="h-6 w-6 rounded-lg font-semibold sm:w-auto sm:h-10 sm:px-4 sm:size-lg"
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        {player.position === 'Goleiro' ? (
                          <span className="text-xs font-medium text-green-500 bg-green-100 px-2 py-1 rounded">FREE</span>
                        ) : player.isMember ? (
                          <span className="text-yellow-500 text-lg">⭐</span>
                        ) : (
                          <span className={`${player.isPaid ? 'text-green-500' : 'text-red-500'}`}>
                            {player.isPaid ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Modais */}
        {showPixModal && (
          <PixPaymentModal
            isOpen={showPixModal}
            onClose={() => setShowPixModal(false)}
            playerName={pixModalPlayer?.name}
            matchPrice={matchSettings.matchPrice}
            isGoalkeeper={pixModalPlayer?.isGoalkeeper}
            isWaitingList={pixModalPlayer?.isWaitingList}
          />
        )}

        {showGuestModal && (
          <GuestPlayerModal
            isOpen={showGuestModal}
            onClose={() => setShowGuestModal(false)}
            onAddGuest={handleAddGuest}
            isGuestListOpen={isGuestButtonAvailable}
            currentUser={currentUser} // Adicionado currentUser
            matchSettings={matchSettings} // Adicionado matchSettings
          />
        )}

        {showUserManagementModal && (
          <UserManagementModal
            isOpen={showUserManagementModal}
            onClose={() => setShowUserManagementModal(false)}
            currentUser={currentUser}
            matchSettings={matchSettings}
            userService={userService} // Adicionado userService
          />
        )}

        {/* Modal de confirmação de saída */}
        <Dialog open={showLeaveConfirmationModal} onOpenChange={setShowLeaveConfirmationModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Saída</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja sair da lista da partida?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowLeaveConfirmationModal(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={handleConfirmLeave}>
                Confirmar Saída
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Mensagem em tela cheia com contador */}
        {showFullScreenMessage && (
          <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
            <div className="text-center text-white p-8 max-w-md">
              <div className="mb-6">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Saída Confirmada!</h2>
                <p className="text-lg mb-4">
                  Você saiu da lista com sucesso!
                </p>
                {promotedPlayer && (
                  <p className="text-sm text-gray-300 mb-4">
                    <strong>{promotedPlayer.name}</strong> foi promovido da lista de espera para a lista principal.
                  </p>
                )}
              </div>
              
              <div className="mb-6">
                <div className="text-6xl font-bold text-green-500 mb-2">{countdown}</div>
                <p className="text-lg">
                  Redirecionando para o WhatsApp para compartilhar a lista atualizada...
                </p>
              </div>
              
              <div className="flex items-center justify-center gap-2 text-green-500">
                <Share2 className="h-5 w-5" />
                <span>Preparando compartilhamento</span>
              </div>
            </div>
          </div>
        )}

        {/* Mensagem de remoção */}
        {showRemovalMessage && (
          <Dialog open={showRemovalMessage} onOpenChange={setShowRemovalMessage}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Saída Confirmada</DialogTitle>
                <DialogDescription>
                  {promotedPlayer ? (
                    <>
                      Você saiu da lista com sucesso! 
                      <br />
                      <strong>{promotedPlayer.name}</strong> foi promovido da lista de espera para a lista principal.
                    </>
                  ) : (
                    "Você saiu da lista com sucesso!"
                  )}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button onClick={() => setShowRemovalMessage(false)}>
                  OK
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  )
}

export default MatchList

