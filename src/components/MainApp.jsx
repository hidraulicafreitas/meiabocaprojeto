import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import {
  Home,
  Users,
  Trophy,
  BarChart3,
  Settings,
  LogOut,
  Calendar,
  DollarSign,
  Menu,
  X,
  Star,
  Clock
} from 'lucide-react'


// Componentes
import Login from './Login'
import Register from './Register'
import GroupRules from './GroupRules'
import UserProfile from './UserProfile'
import MatchList from './MatchList'
import Ranking from './Ranking'
import MatchSettings from '././MatchSettings'
import UserManagement from './UserManagement'
import UserManagementModal from './UserManagementModal'
import MemberManagement from './MemberManagement'
import MembersView from './MembersView'


import FinanceControl from './FinanceControl'
import MatchScoreboard from './MatchScoreboard'
import TeamLineup from './TeamLineup'
import TransparencyPortal from './TransparencyPortal'

// Serviços Firebase
import {
  userService,
  settingsService,
  matchListService,
  statsService,
  financeService,
  lineupService,
  scoreboardService,
  initializeDefaultData
} from '../lib/firestoreService'
import { auth } from '../lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { loginUser, logoutUser, changeUserPassword, registerUser as authRegisterUser, updateUserProfile as authUpdateUserProfile, updateUserByAdmin, updateUserStatsByAdmin, deleteUserByAdmin } from '../lib/authService'

// Logo
import logo from '../assets/new-logo.png'

import { getProfileImageByPosition } from "../lib/playerImages"


const MainApp = () => {
  const [currentUser, setCurrentUser] = useState(null)
  const [users, setUsers] = useState([])
  const [currentView, setCurrentView] = useState('home')
  const [showRules, setShowRules] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [matchSettings, setMatchSettings] = useState({})
  const [currentMatchList, setCurrentMatchList] = useState({ players: [], waitingList: [], isOpen: false })
  const [loading, setLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState("")
  const [countdown, setCountdown] = useState(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [showAdminSubmenu, setShowAdminSubmenu] = useState(false)
  const [userLastMatchStats, setUserLastMatchStats] = useState(null)
  const [lastMatchPodium, setLastMatchPodium] = useState(null)
  const [showUserManagementModal, setShowUserManagementModal] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(getBrasiliaTime(new Date()));
    }, 1000); // Atualiza a cada segundo para maior precisão
    return () => clearInterval(interval);
  }, []);



  const getBrasiliaTime = (date) => {
    const offset = -3; // GMT-3
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * offset));
  };

  const calculateTimeUntilListOpens = () => {
    if (!matchSettings.listOpenDayOfWeek || !matchSettings.listOpenTime) return null

    const nowBrasilia = getBrasiliaTime(new Date());
    const dayMap = {
      'domingo': 0, 'segunda-feira': 1, 'terça-feira': 2, 'quarta-feira': 3,
      'quinta-feira': 4, 'sexta-feira': 5, 'sábado': 6
    }
    
    const targetDay = dayMap[matchSettings.listOpenDayOfWeek?.toLowerCase()]
    const [openHour, openMinute] = (matchSettings.listOpenTime || '18:00').split(':').map(Number)
    
    const nextOpening = new Date(nowBrasilia.getFullYear(), nowBrasilia.getMonth(), nowBrasilia.getDate(), openHour, openMinute, 0, 0);
    
    const currentDay = nowBrasilia.getDay();
    let daysUntilTarget = targetDay - currentDay;
    
    if (daysUntilTarget < 0 || (daysUntilTarget === 0 && nowBrasilia.getTime() >= nextOpening.getTime())) {
      daysUntilTarget += 7;
    }
    
    nextOpening.setDate(nextOpening.getDate() + daysUntilTarget);
    
    const timeDiff = nextOpening.getTime() - nowBrasilia.getTime();
    
    if (timeDiff <= 0) return null
    
    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000)
    
    return { days, hours, minutes, seconds }
  }

  const calculateTimeUntilMatchStarts = () => {
    // O cronômetro deve ser exibido até o horário do jogo, independente do status de finalização.
    // Apenas não calculamos se não houver horário configurado.
    if (!matchSettings.dayOfWeek || !matchSettings.matchTime) return null

    const nowBrasilia = getBrasiliaTime(new Date());
    const dayMap = {
      'domingo': 0, 'segunda-feira': 1, 'terça-feira': 2, 'quarta-feira': 3,
      'quinta-feira': 4, 'sexta-feira': 5, 'sábado': 6
    }
    
    const targetDay = dayMap[matchSettings.dayOfWeek?.toLowerCase()]
    const [matchHour, matchMinute] = (matchSettings.matchTime || '20:00').split(':').map(Number)
    
    const nextMatch = new Date(nowBrasilia.getFullYear(), nowBrasilia.getMonth(), nowBrasilia.getDate(), matchHour, matchMinute, 0, 0);
    
    const currentDay = nowBrasilia.getDay();
    let daysUntilTarget = targetDay - currentDay;
    
    if (daysUntilTarget < 0 || (daysUntilTarget === 0 && nowBrasilia.getTime() >= nextMatch.getTime())) {
      daysUntilTarget += 7;
    }
    
    nextMatch.setDate(nextMatch.getDate() + daysUntilTarget);
    
    const timeDiff = nextMatch.getTime() - nowBrasilia.getTime();
    
    if (timeDiff <= 0) return null
    
    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000)
    
    return { days, hours, minutes, seconds }
  }


  // Função para verificar se a partida foi finalizada
  const checkIfMatchIsFinished = () => {
    // Aqui você pode implementar a lógica para verificar se a partida foi finalizada
    // Por exemplo, verificar se há gols marcados no placar ou se há um flag de "partida finalizada"
    // Por enquanto, vamos assumir que a partida é finalizada se há pelo menos um gol
    return true // Temporário - implementar lógica real baseada no placar
  }

  // Função para verificar se o placar da partida deve estar visível
  const isMatchScoreboardVisible = () => {
    // Se a partida foi marcada como finalizada nas configurações, não mostrar
    if (matchSettings.isMatchFinished) return false
    
    if (!matchSettings.dayOfWeek || !matchSettings.matchTime) return false

    const nowBrasilia = getBrasiliaTime(new Date());
    const dayMap = {
      'domingo': 0, 'segunda-feira': 1, 'terça-feira': 2, 'quarta-feira': 3,
      'quinta-feira': 4, 'sexta-feira': 5, 'sábado': 6
    }
    
    const matchDay = dayMap[matchSettings.dayOfWeek?.toLowerCase()]
    const [matchHour, matchMinute] = (matchSettings.matchTime || '20:00').split(':').map(Number)
    
    const currentDay = nowBrasilia.getDay();
    const currentTime = nowBrasilia.getHours() * 60 + nowBrasilia.getMinutes();
    const matchTime = matchHour * 60 + matchMinute;
    
    // O placar deve ser visível no dia da partida, a partir da hora do jogo.
    // Ele permanece visível até que o admin pressione "FINALIZAR PARTIDA" (que define isMatchFinished como true)
    if (currentDay === matchDay) {
      return currentTime >= matchTime
    }
    
    return false
  }

  // Atualizar cronômetro a cada segundo
  useEffect(() => {
    const interval = setInterval(() => {
      // Cronômetro para abertura da lista
      if (!matchSettings?.isListOpenManually && matchSettings.listOpenDayOfWeek && matchSettings.listOpenTime) {
        setCountdown(calculateTimeUntilListOpens())
      } else {
        setCountdown(null)
      }

      // Lógica para garantir que o placar seja visível no horário do jogo.
      // O placar deve ser visível no dia do jogo, a partir da hora do jogo.
      const timeUntilMatch = calculateTimeUntilMatchStarts()
      if (timeUntilMatch && timeUntilMatch.days === 0 && timeUntilMatch.hours === 0 && timeUntilMatch.minutes === 0 && timeUntilMatch.seconds === 0) {
        // Se o cronômetro zerou, significa que o horário do jogo chegou.
        // Se a partida estiver marcada como finalizada, desmarcamos para o placar aparecer.
        if (matchSettings.isMatchFinished) {
          settingsService.setMatchFinished(false) // Garante que o placar seja visível
          setMatchSettings(prev => ({ ...prev, isMatchFinished: false })) // Atualiza o estado local
        }
      }

    }, 1000)

    return () => clearInterval(interval)
  }, [matchSettings.isListOpenManually, matchSettings.listOpenDayOfWeek, matchSettings.listOpenTime, matchSettings.dayOfWeek, matchSettings.matchTime, matchSettings.isMatchFinished])

  useEffect(() => {
    const initApp = async () => {
      try {
        setLoading(true)
        await initializeDefaultData()
        
        // Verificar sócios expirados
        try {
          await userService.removeExpiredMembers()
        } catch (error) {
          console.error("Erro ao verificar sócios expirados:", error)
        }
        
        // Listener para matchSettings
        const unsubscribeSettings = settingsService.onSettingsChange(async (updatedSettings) => {
          setMatchSettings(updatedSettings);
        })

        // Listener para currentMatchList
        const unsubscribeMatchList = matchListService.onCurrentMatchListChange((updatedMatchList) => {
          setCurrentMatchList(updatedMatchList)
        })

        const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
          if (user) {
            const userData = await userService.getUserByUid(user.uid)
            if (userData) {
              setCurrentUser({ 
                ...user, 
                ...userData, 
                isAdmin: userData.isAdmin || false,
                membershipExpiration: userData.memberExpirationDate || userData.membershipExpiration
              })
            } else {
              setCurrentUser(null)
              await logoutUser()
            }
          } else {
            setCurrentUser(null)
            setCurrentView("home") // Garante que a view seja 'home' quando não há usuário logado
          }
          setLoading(false)
        })

        return () => {
          unsubscribeSettings()
          unsubscribeMatchList()
          unsubscribeAuth()
        }
      } catch (error) {
        console.error("Erro ao inicializar aplicação:", error)
        setLoading(false)
      }
    }

    initApp()
  }, [])

  // Garantir que todos os usuários sejam sempre carregados para o ranking
  useEffect(() => {
    const ensureAllUsersLoaded = async () => {
      if (users.length === 0) {
        try {
          const allUsers = await userService.getAllUsers()
          setUsers(allUsers)
        } catch (error) {
          console.error('Erro ao garantir carregamento de usuários:', error)
        }
      }
    }

    ensureAllUsersLoaded()
  }, [users.length])

  const showSaveMessage = (message = 'Salvo com sucesso!') => {
    setSaveMessage(message)
    setTimeout(() => setSaveMessage(''), 3000)
  }

  const handleLogin = async (username, password) => {
    try {
      const result = await loginUser(username, password)
      if (result.success) {
        showSaveMessage("Login realizado com sucesso!")
        setCurrentView("home") // Redireciona para a tela inicial após o login
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      console.error("Erro no login:", error)
      return { success: false, error: "Erro ao fazer login" }
    }
  }

  const handleRegister = async (userData) => {
    try {
      const existingUser = await userService.getUserByUsername(userData.username)
      if (existingUser) {
        return { success: false, error: 'Nome de usuário já existe' }
      }

      const result = await authRegisterUser(userData)
      if (result.success) {
        showSaveMessage('Usuário criado com sucesso!')
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      console.error('Erro no registro:', error)
      return { success: false, error: 'Erro ao criar usuário' }
    }
  }

  const handleLogout = async () => {
    try {
      await logoutUser()
      setCurrentUser(null) // Limpar o usuário atual
      setCurrentView('home') // Redirecionar para a tela inicial (login)
      showSaveMessage('Logout realizado com sucesso!')
      window.location.reload(); // Forçar a atualização da página
      return { success: true }
    } catch (error) {
      console.error('Erro ao fazer logout:', error)
      return { success: false, error: 'Erro ao fazer logout' }
    }
  }

  const handleUpdateProfile = async (userData) => {
    try {
      const result = await authUpdateUserProfile(currentUser.uid, userData) // Passar UID
      if (result.success) {
        // Atualizar o estado do usuário atual com os novos dados
        setCurrentUser(prevUser => ({
          ...prevUser,
          ...userData
        }))
        showSaveMessage('Perfil atualizado com sucesso!')
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error)
      return { success: false, error: 'Erro ao atualizar perfil' }
    }
  }

  const handleChangePassword = async (oldPassword, newPassword) => {
    try {
      const result = await changeUserPassword(oldPassword, newPassword)
      if (result.success) {
        showSaveMessage('Senha alterada com sucesso!')
        return { success: true }
      } else {
        throw new Error(result.error || 'Erro desconhecido ao alterar senha.')
      }
    } catch (error) {
      console.error('Erro ao alterar senha:', error)
      throw error
    }
  }

  const handleUpdateSettings = async (settings) => {
    try {
      await settingsService.updateSettings(settings)
      setMatchSettings({ ...matchSettings, ...settings })
      showSaveMessage('Configurações salvas com sucesso!')
      return { success: true }
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error)
      return { success: false, error: 'Erro ao salvar configurações' }
    }
  }

  const handleAddTransaction = async (transaction) => {
    try {
      await financeService.addTransaction(transaction)
      showSaveMessage('Transação adicionada com sucesso!')
      return { success: true }
    } catch (error) {
      console.error('Erro ao adicionar transação:', error)
      return { success: false, error: 'Erro ao adicionar transação' }
    }
  }

  const handleUpdateUserByAdmin = async (userId, userData) => {
    try {
      const result = await updateUserByAdmin(userId, userData)
      if (result.success) {
        showSaveMessage('Usuário atualizado pelo admin com sucesso!')
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      console.error('Erro ao atualizar usuário pelo admin:', error)
      return { success: false, error: 'Erro ao atualizar usuário pelo admin' }
    }
  }

  const handleUpdateUserStats = async (userId, statsData) => {
    try {
      const result = await updateUserStatsByAdmin(userId, statsData)
      if (result.success) {
        showSaveMessage('Estatísticas atualizadas com sucesso!')
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      console.error('Erro ao atualizar estatísticas:', error)
      return { success: false, error: 'Erro ao atualizar estatísticas' }
    }
  }

  const handleSaveMatchScore = async (scoreData) => {
    try {
      // Implementar salvamento do placar no Firestore
      showSaveMessage('Placar salvo com sucesso!')
      return { success: true }
    } catch (error) {
      console.error('Erro ao salvar placar:', error)
      return { success: false, error: 'Erro ao salvar placar' }
    }
  }

  const handleShareScoreWhatsApp = (message) => {
    try {
      const encodedMessage = encodeURIComponent(message)
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank')
    } catch (error) {
      console.error('Erro ao compartilhar no WhatsApp:', error)
    }
  }

  const handleShareMatchListWhatsApp = () => {
    try {
      const mainList = currentMatchList?.players || []
      const waitingList = currentMatchList?.waitingList || []
      
      let message = `🏆 *${matchSettings.courtName || 'Arena Fut 7'}*\n`
      message += `📅 ${matchSettings.dayOfWeek || 'Quinta-feira'} - ${matchSettings.matchTime || '20:00'}\n`
      message += `💰 R$ ${matchSettings.matchPrice || '25'} por jogador\n\n`
      
      if (mainList.length > 0) {
        message += `✅ *LISTA PRINCIPAL (${mainList.length}/${matchSettings.maxPlayers || 16}):*\n`
        mainList.forEach((player, index) => {
          const paidIcon = player.isPaid ? '💰' : '❌'
          const positionIcon = player.position === 'Goleiro' ? '🥅' : '⚽'
          message += `${index + 1}. ${positionIcon} ${player.name} ${paidIcon}\n`
        })
        message += '\n'
      }
      
      if (waitingList.length > 0) {
        message += `⏳ *LISTA DE ESPERA (${waitingList.length}):*\n`
        waitingList.forEach((player, index) => {
          const positionIcon = player.position === 'Goleiro' ? '🥅' : '⚽'
          message += `${index + 1}. ${positionIcon} ${player.name}\n`
        })
        message += '\n'
      }
      
      message += `📱 *Lista atualizada automaticamente*`
      
      const encodedMessage = encodeURIComponent(message)
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank')
    } catch (error) {
      console.error('Erro ao compartilhar lista no WhatsApp:', error)
    }
  }

  const handleDeleteUserByAdmin = async (userId) => {
    try {
      const result = await deleteUserByAdmin(userId)
      if (result.success) {
        showSaveMessage('Usuário excluído pelo admin com sucesso!')
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      console.error('Erro ao excluir usuário pelo admin:', error)
      return { success: false, error: 'Erro ao excluir usuário pelo admin' }
    }
  }

  const handleSaveLineup = async (lineupData) => {
    try {
      await lineupService.saveLineup(lineupData)
      showSaveMessage('Escalação salva com sucesso!')
      return { success: true }
    } catch (error) {
      console.error('Erro ao salvar escalação:', error)
      return { success: false, error: 'Erro ao salvar escalação' }
    }
  }

  const handleStartMatch = async (matchData) => {
    try {
      // Salvar escalação final e iniciar partida
      await lineupService.saveLineup({
        ...matchData,
        isActive: true,
        matchStarted: true
      })
      await settingsService.setMatchFinished(false) // Garante que o placar seja visível
      setMatchSettings(prev => ({ ...prev, isMatchFinished: false })) // Atualiza o estado local
      showSaveMessage("Partida iniciada com sucesso!")
      setCurrentView("match-scoreboard")
      return { success: true }
    } catch (error) {
      console.error('Erro ao iniciar partida:', error)
      return { success: false, error: 'Erro ao iniciar partida' }
    }
  }

  const handleStartNewMatch = async () => {
    try {
      // Marcar partida como não finalizada no banco de dados
      await settingsService.setMatchFinished(false)
      
      // Atualizar configurações locais
      setMatchSettings(prev => ({
        ...prev,
        isMatchFinished: false,
        matchFinishedAt: null
      }))
      
      // Ocultar card de revisão de estatísticas
      setShowStatsReview(false)
      setUserLastMatchStats(null)
      
      showSaveMessage("Nova partida iniciada! Placar disponível novamente.")
    } catch (error) {
      console.error("Erro ao iniciar nova partida:", error)
      showSaveMessage("Erro ao iniciar nova partida. Tente novamente.")
    }
  }

  const handleFinishMatch = async () => {
    try {
      // Marcar partida como finalizada no banco de dados
      await settingsService.setMatchFinished(true)
      
      // Atualizar configurações locais
      setMatchSettings(prev => ({
        ...prev,
        isMatchFinished: true,
        matchFinishedAt: new Date()
      }))
      
      // Atualizar pódio imediatamente
      await scoreboardService.updateLastMatchPodium();
      const updatedPodium = await scoreboardService.getLastMatchPodium();
      setLastMatchPodium(updatedPodium);

      // Limpar placar (as estatísticas já foram aplicadas no saveMatchStats dentro do MatchScoreboard)
      await scoreboardService.clearScore();

      setCurrentView("home")
      showSaveMessage("Partida finalizada! Estatísticas aplicadas ao ranking.")

      // Alternar a prioridade de escolha de time para a próxima partida
      if (matchSettings.captain1 && matchSettings.captain2) {
        const nextFirstPickCaptainId = matchSettings.firstPickCaptainId === matchSettings.captain1
          ? matchSettings.captain2
          : matchSettings.captain1;
        await settingsService.updateSettings({ firstPickCaptainId: nextFirstPickCaptainId });
      }

      // Buscar estatísticas do usuário atual da última partida
      const lastMatchStats = await scoreboardService.getLastMatchStatsForPlayer(currentUser.uid)
      setUserLastMatchStats(lastMatchStats)
    } catch (error) {
      console.error("Erro ao finalizar partida:", error)
      showSaveMessage("Erro ao finalizar partida. Tente novamente.")
    }
  }

  // Função para alternar o status de pagamento de um jogador
  const handleTogglePayment = async (playerId) => {
    try {
      await matchListService.togglePlayerPaymentStatus(playerId);
      showSaveMessage('Status de pagamento atualizado!');
    } catch (error) {
      console.error('Erro ao alternar status de pagamento:', error);
      showSaveMessage('Erro ao atualizar status de pagamento.');
    }
  };

  // Função para sair da lista
  const handleLeaveMatch = async (playerId) => {
    try {
      console.log('Saindo da lista:', playerId);
      await matchListService.removePlayerFromList(playerId);
      showSaveMessage('Você saiu da lista com sucesso!');
    } catch (error) {
      console.error('Erro ao sair da lista:', error);
      showSaveMessage('Erro ao sair da lista.');
    }
  };

  // Função para entrar na lista
  const handleJoinMatch = async () => {
    try {
      console.log('Entrando na lista:', currentUser.id);
      await matchListService.addPlayerToList(currentUser.id, currentUser);
      showSaveMessage('Você entrou na lista com sucesso!');
    } catch (error) {
      console.error('Erro ao entrar na lista:', error);
      showSaveMessage('Erro ao entrar na lista.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <img src={logo} alt="Meia Boca Fut 7" className="w-32 h-32 mx-auto mb-4 animate-pulse" />
          <div className="text-xl text-yellow-400 font-semibold">Carregando...</div>
        </div>
      </div>
    )
  }

  if (!currentUser) {
    if (showRules) {
      return (
        <GroupRules
          onAccept={() => {
            setShowRules(false)
            setShowRegister(true)
          }}
          onReject={() => setShowRules(false)}
          matchSettings={matchSettings}
        />
      )
    }

    if (showRegister) {
      return (
        <Register
          onRegister={handleRegister}
          onSwitchToLogin={() => {
            setShowRegister(false)
            setShowRules(false)
          }}
        />
      )
    }

    return (
      <Login
        onLogin={handleLogin}
        onSwitchToRegister={() => setShowRules(true)}
      />
    )
  }

  const isListOpen = matchSettings.isListOpenManually; // Controlado manualmente

  const calculateAge = (birthDate) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const calculateRemainingGames = (expirationDate, matchDayOfWeek) => {
    if (!expirationDate || !matchDayOfWeek) return null;

    let expiration;
    if (expirationDate && typeof expirationDate.toDate === 'function') {
      expiration = getBrasiliaTime(expirationDate.toDate());
    } else if (expirationDate) {
      expiration = getBrasiliaTime(new Date(expirationDate));
    } else {
      return null;
    }

    const today = getBrasiliaTime(new Date());

    if (expiration < today) return 0; // Membership expired

    const dayMap = {
      'domingo': 0, 'segunda-feira': 1, 'terça-feira': 2, 'quarta-feira': 3,
      'quinta-feira': 4, 'sexta-feira': 5, 'sábado': 6
    };
    const targetDay = dayMap[matchDayOfWeek.toLowerCase()];

    let count = 0;
    let currentDate = new Date(today.getTime());
    currentDate.setHours(0, 0, 0, 0); // Normalize to start of day

    // Find the first occurrence of the target day from today or future
    while (currentDate.getDay() !== targetDay) {
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Count occurrences until expiration
    while (currentDate <= expiration) {
      count++;
      currentDate.setDate(currentDate.getDate() + 7); // Move to next week
    }
    return count;
  };

  const formatExpirationDate = (date) => {
    if (!date) return "";
    let d;
    if (date && typeof date.toDate === 'function') {
      d = date.toDate();
    } else if (date) {
      d = new Date(date);
    } else {
      return "";
    }
    return d.toLocaleDateString();
  };

  const renderContent = () => {
    const viewToRender = currentView || 'home'; // Garante que a view padrão seja 'home'
    switch (viewToRender) {
      case 'home':
        console.log("renderContent: Case 'home' ativado.", { currentUser, matchSettings, currentMatchList, isListOpen });
        return (
          <div className="p-6 space-y-6">
            <div className="max-w-4xl mx-auto">
              {!currentUser.isMember && (
                <Card className="bg-card/95 backdrop-blur-sm border-border/50 mb-6">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="w-16 h-16 border-2 border-yellow-500">
                        <AvatarImage 
                          src={currentUser.profileImageUrl || getProfileImageByPosition(currentUser.position)} 
                          alt={currentUser.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-muted">
                          <img src={getProfileImageByPosition(currentUser.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <h1 className={`text-2xl font-bold ${currentUser.isMember ? 'bg-gradient-to-r from-yellow-300 to-yellow-500 bg-clip-text text-transparent' : 'bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent'}`}>
                            Bem-vindo, {currentUser.name}!
                          </h1>
                          {currentUser.isMember && (
                            <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {currentUser.isMember ? 'Sócio Meia Boca' : (currentUser.isAdmin ? 'Administrador' : 'Jogador')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {currentUser.isMember && (
                <Card className="bg-transparent border-none shadow-none mb-6">
                  <CardContent className="p-0">
                    <div className="flex flex-col items-center text-center">
                      <div className="relative w-full max-w-sm rounded-lg overflow-hidden shadow-lg bg-gradient-to-br from-gray-800 to-gray-900 p-6 border border-yellow-600">
                        <h3 className="text-white text-sm md:text-lg font-bold mb-4">Carteirinha de Sócio Meia Boca - CSMB</h3>
                        <div className="flex items-center justify-between mb-4">
                          <Avatar className="w-24 h-24 border-4 border-yellow-500">
                            <AvatarImage 
                              src={currentUser.profileImageUrl || getProfileImageByPosition(currentUser.position)} 
                              alt={currentUser.name}
                              className="object-cover"
                            />
                            <AvatarFallback className="bg-muted">
                              <img src={getProfileImageByPosition(currentUser.position)} alt="Jogador" className="w-full h-full object-cover opacity-80" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="text-right">
                            <p className="text-lg font-semibold text-white">{currentUser.name}</p>
                            <p className="text-sm text-yellow-300">Sócio Meia Boca</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-sm text-gray-300 w-full">
                          <div className="flex flex-col items-center">
                            <p className="font-medium text-yellow-400">Posição:</p>
                            <p>{currentUser.position}</p>
                          </div>
                          <div className="flex flex-col items-center">
                            <p className="font-medium text-yellow-400">Jogos Restantes:</p>
                            <p>{calculateRemainingGames(currentUser.membershipExpiration, matchSettings.dayOfWeek)}</p>
                          </div>
                          <div className="flex flex-col items-center">
                            <p className="font-medium text-yellow-400">Idade:</p>
                            <p>{calculateAge(currentUser.birthDate)} anos</p>
                          </div>
                        </div>
                        <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                          Válido até: {formatExpirationDate(currentUser.membershipExpiration)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Card Próximas Partidas / Lista Aberta/Fechada */}
                {isListOpen ? (
                  <Card
                    className="bg-card/95 backdrop-blur-sm border-border/50 cursor-pointer hover:bg-card/80 transition-colors"
                    onClick={() => setCurrentView("match-list")}
                  >
                    <CardContent className="p-6 text-center">
                      <Calendar className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-foreground mb-2">Próximas Partidas</h3>
                      <div>
                        <p className="text-sm text-green-400 font-semibold mb-2">Lista Aberta</p>
                        <div className="text-xs text-muted-foreground">
                          <div>
                            Linha: {(currentMatchList?.players || []).filter(p => p.position !== 'Goleiro').length}/{matchSettings.maxPlayers}
                          </div>
                          <div>
                            Goleiros: {(currentMatchList?.players || []).filter(p => p.position === 'Goleiro').length}/{matchSettings.maxGoalkeepers || 2}
                          </div>
                          <div className="text-yellow-400 font-semibold mt-1">
                            {Math.max(0, matchSettings.maxPlayers - (currentMatchList?.players || []).filter(p => p.position !== 'Goleiro').length)} vagas linha restantes
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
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
                )}

                <Card
                  className="bg-card/95 backdrop-blur-sm border-border/50 cursor-pointer hover:bg-card/80 transition-colors"
                  onClick={() => setCurrentView('ranking')}
                >
                  <CardContent className="p-6 text-center">
                    <Trophy className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Ranking</h3>
                    <p className="text-sm text-muted-foreground">
                      Ver classificações
                    </p>
                  </CardContent>
                </Card>

                <Card
                  className="bg-card/95 backdrop-blur-sm border-border/50 cursor-pointer hover:bg-card/80 transition-colors"
                  onClick={() => setCurrentView('profile')}
                >
                  <CardContent className="p-6 text-center">
                    <BarChart3 className="w-12 h-12 text-green-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Estatísticas</h3>
                    <p className="text-sm text-muted-foreground">
                      Seus números
                    </p>
                  </CardContent>
                </Card>
              </div>

              {isMatchScoreboardVisible() && (
                <Card className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border-blue-500/30 mt-6 cursor-pointer hover:from-blue-500/30 hover:to-cyan-500/30 transition-all duration-300" onClick={() => setCurrentView("match-scoreboard")}>
                  <CardHeader>
                    <CardTitle className="text-xl text-center bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent flex items-center justify-center gap-2">
                      ⚽ PLACAR DA PARTIDA
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-muted-foreground mb-4">
                        A partida está rolando! Registre os gols e assistências em tempo real.
                      </p>
                      
                      <Button
                        onClick={() => setCurrentView("match-scoreboard")}
                        className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold"
                      >
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Acessar Placar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Card de Revisão de Estatísticas */}
              {currentUser && userLastMatchStats && (
                <Card className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-500/30 mt-6">
                  <CardHeader>
                    <CardTitle className="text-xl text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent flex items-center justify-center gap-2">
                      📊 REVISAR SUAS ESTATÍSTICAS
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center space-y-4">
                      <p className="text-muted-foreground mb-4">
                        Revise suas estatísticas da última partida:
                      </p>
                      
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <div className="text-2xl font-bold text-green-400">{userLastMatchStats.goals || 0}</div>
                            <div className="text-sm text-muted-foreground">Gols</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-blue-400">{userLastMatchStats.assists || 0}</div>
                            <div className="text-sm text-muted-foreground">Assistências</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-purple-400">{userLastMatchStats.saves || 0}</div>
                            <div className="text-sm text-muted-foreground">Defesas</div>
                          </div>
                        </div>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        Se você acredita que alguma estatística está incorreta, entre em contato com o administrador.
                      </p>
                      
                      <div className="flex gap-2 justify-center">
                        <Button
                          onClick={() => setShowStatsReview(false)}
                          className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold"
                        >
                          Entendi
                        </Button>
                        
                        {currentUser?.isAdmin && (
                          <Button
                            onClick={handleStartNewMatch}
                            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold"
                          >
                            Iniciar Nova Partida
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Pódio da Última Partida */}
              {lastMatchPodium && (
                <Card className="bg-card/95 backdrop-blur-sm border-border/50 mt-6">
                  <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
                      <Trophy className="w-6 h-6 text-yellow-500" />
                      Pódio da Última Partida
                    </CardTitle>
                    <CardDescription className="text-muted-foreground">
                      Destaques da última partida
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                    {lastMatchPodium.goleador && (
                      <div className="flex flex-col items-center text-center bg-muted/50 p-4 rounded-lg">
                        <Badge className="bg-green-500 text-white mb-2">GOLEADOR</Badge>
                        <Avatar className="w-20 h-20 mb-2 border-2 border-green-500">
                          <AvatarImage src={lastMatchPodium.goleador.profileImageUrl || getProfileImageByPosition(lastMatchPodium.goleador.position)} />
                          <AvatarFallback>
                            <img src={getProfileImageByPosition(lastMatchPodium.goleador.position)} alt="Goleador" className="w-full h-full object-cover opacity-80" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="font-bold text-lg text-foreground">{lastMatchPodium.goleador.playerName}</div>
                        <div className="text-sm text-muted-foreground">{lastMatchPodium.goleador.position}</div>
                        <div className="text-xl font-bold text-green-400 mt-2">{lastMatchPodium.goleador.goals} Gols</div>
                      </div>
                    )}
                    {lastMatchPodium.maestroPifador && (
                      <div className="flex flex-col items-center text-center bg-muted/50 p-4 rounded-lg">
                        <Badge className="bg-blue-500 text-white mb-2">MAESTRO PIFADOR</Badge>
                        <Avatar className="w-20 h-20 mb-2 border-2 border-blue-500">
                          <AvatarImage src={lastMatchPodium.maestroPifador.profileImageUrl || getProfileImageByPosition(lastMatchPodium.maestroPifador.position)} />
                          <AvatarFallback>
                            <img src={getProfileImageByPosition(lastMatchPodium.maestroPifador.position)} alt="Maestro Pifador" className="w-full h-full object-cover opacity-80" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="font-bold text-lg text-foreground">{lastMatchPodium.maestroPifador.playerName}</div>
                        <div className="text-sm text-muted-foreground">{lastMatchPodium.maestroPifador.position}</div>
                        <div className="text-xl font-bold text-blue-400 mt-2">{lastMatchPodium.maestroPifador.assists} Assistências</div>
                      </div>
                    )}
                    {lastMatchPodium.muralha && (
                      <div className="flex flex-col items-center text-center bg-muted/50 p-4 rounded-lg">
                        <Badge className="bg-purple-500 text-white mb-2">MURALHA</Badge>
                        <Avatar className="w-20 h-20 mb-2 border-2 border-purple-500">
                          <AvatarImage src={lastMatchPodium.muralha.profileImageUrl || getProfileImageByPosition(lastMatchPodium.muralha.position)} />
                          <AvatarFallback>
                            <img src={getProfileImageByPosition(lastMatchPodium.muralha.position)} alt="Muralha" className="w-full h-full object-cover opacity-80" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="font-bold text-lg text-foreground">{lastMatchPodium.muralha.playerName}</div>
                        <div className="text-sm text-muted-foreground">{lastMatchPodium.muralha.position}</div>
                        <div className="text-xl font-bold text-purple-400 mt-2">{lastMatchPodium.muralha.saves} Defesas</div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}


              {isListOpen && (
                <Card className="bg-card/95 backdrop-blur-sm border-border/50 mt-6">
                  <CardHeader>
                    <CardTitle className="text-xl text-center bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                      🏆 Lista da Partida Aberta
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-muted-foreground mb-4">
                        A lista para a próxima partida está aberta!
                      </p>
                      
                      {/* Informações de vagas */}
                      <div className="bg-muted/50 p-4 rounded-lg mb-4">
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <div className="text-xl font-bold text-blue-400">
                              {(currentMatchList?.players || []).filter(p => p.position !== 'Goleiro').length}
                            </div>
                            <div className="text-xs text-muted-foreground">Jogadores Linha</div>
                          </div>
                          <div>
                            <div className="text-xl font-bold text-green-400">
                              {(currentMatchList?.players || []).filter(p => p.position === 'Goleiro').length}
                            </div>
                            <div className="text-xs text-muted-foreground">Goleiros</div>
                          </div>
                          <div>
                            <div className="text-xl font-bold text-yellow-400">
                              {Math.max(0, matchSettings.maxPlayers - (currentMatchList?.players || []).filter(p => p.position !== 'Goleiro').length)}
                            </div>
                            <div className="text-xs text-muted-foreground">Vagas Linha</div>
                          </div>
                        </div>
                        
                        {(currentMatchList?.waitingList || []).length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border/50">
                            <div className="text-lg font-semibold text-orange-400">
                              {(currentMatchList?.waitingList || []).length}
                            </div>
                            <div className="text-xs text-muted-foreground">Na Lista de Espera</div>
                          </div>
                        )}
                      </div>
                      
                      <Button
                        onClick={() => setCurrentView("match-list")}
                        className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                      >
                        Ver Lista Completa
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Ocultar o card da LISTA FECHADA quando a lista estiver ABERTA */}
              {!isListOpen && countdown && (
                <Card className="bg-card/95 backdrop-blur-sm border-border/50 mt-6">
                  <CardHeader>
                    <CardTitle className="text-xl text-center bg-gradient-to-r from-orange-400 to-red-600 bg-clip-text text-transparent">
                      ⏰ Lista Fechada
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-muted-foreground mb-4">
                        A lista abrirá em:
                      </p>
                      <div className="grid grid-cols-4 gap-4 mb-4">
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-400">{countdown.days}</div>
                          <div className="text-xs text-muted-foreground">Dias</div>
                        </div>
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-400">{countdown.hours}</div>
                          <div className="text-xs text-muted-foreground">Horas</div>
                        </div>
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-400">{countdown.minutes}</div>
                          <div className="text-xs text-muted-foreground">Minutos</div>
                        </div>
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-400">{countdown.seconds}</div>
                          <div className="text-xs text-muted-foreground">Segundos</div>
                        </div>
                      </div>
                      <div className="bg-muted/50 p-4 rounded-lg mb-4">
                        <p className="text-sm text-muted-foreground">
                          <strong>Abertura:</strong> {matchSettings.listOpenDayOfWeek} às {matchSettings.listOpenTime}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          <strong>Partida:</strong> {matchSettings.dayOfWeek} às {matchSettings.matchTime}
                        </p>
                      </div>
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                        <div className="flex items-center justify-center gap-2 text-blue-300 mb-2">
                          <Users className="w-5 h-5" />
                          <span className="font-semibold">Informação para Convidados</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <strong>Abertura para Convidados:</strong> {matchSettings.guestListOpenDayOfWeek || matchSettings.listOpenDayOfWeek} às {matchSettings.guestListOpenTime || matchSettings.listOpenTime}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )

      case 'profile':
        console.log("renderContent: Case 'profile' ativado.", { currentUser });
        return (
          <UserProfile
            user={currentUser}
            onUpdateProfile={handleUpdateProfile}
            onChangePassword={handleChangePassword}
          />
        )

      case 'match-list':
        console.log("renderContent: Case 'match-list' ativado.", { users, currentUser, matchSettings, currentMatchList });
        return (
          <MatchList
            players={users}
            currentUser={currentUser}
            matchSettings={matchSettings}
            isAdmin={currentUser.isAdmin}
            onTogglePayment={handleTogglePayment} // Passando a função para MatchList
            onLeaveMatch={handleLeaveMatch} // Passando a função para MatchList
            onJoinMatch={handleJoinMatch} // Passando a função para MatchList
            onShareWhatsApp={handleShareMatchListWhatsApp} // Passando a função para MatchList
            currentMatchList={currentMatchList}
          />
        )

      case 'ranking':
        console.log("renderContent: Case 'ranking' ativado.", { users });
        return <Ranking players={users} currentUser={currentUser} />

      case 'settings':
        console.log("renderContent: Case 'settings' ativado.", { matchSettings, users });
        return (
          <MatchSettings
            matchSettings={matchSettings}
            onUpdateSettings={handleUpdateSettings}
            users={users}
          />
        )

      case 'user-management':
        console.log("renderContent: Case 'user-management' ativado.", { users });
        return (
          <UserManagement
            users={users}
            onUpdateUser={handleUpdateUserByAdmin}
            onUpdateUserStats={handleUpdateUserStats}
            onDeleteUser={handleDeleteUserByAdmin}
          />
        )

      case 'post-match-evaluation':
        console.log("renderContent: Case 'post-match-evaluation' ativado.");
        return (
          <PostMatchEvaluation
            matchPlayers={users}
            currentUser={currentUser}
            currentMatchList={currentMatchList}
            onSubmitEvaluation={statsService.submitEvaluation}
          />
        )

      case 'match-scoreboard':
        console.log("renderContent: Case 'match-scoreboard' ativado.", { currentMatchList, currentUser });
        return (
          <MatchScoreboard
            matchPlayers={currentMatchList?.players || []}
            currentUser={currentUser}
            onSaveScore={handleSaveMatchScore}
            onShareWhatsApp={handleShareScoreWhatsApp}
            onFinishMatch={handleFinishMatch}
          />
        )

      case 'team-lineup':
        console.log("renderContent: Case 'team-lineup' ativado.", { currentMatchList, currentUser, matchSettings });
        return (
          <TeamLineup
            players={currentMatchList?.players || []}
            currentUser={currentUser}
            onSaveLineup={handleSaveLineup}
            onStartMatch={handleStartMatch}
            currentMatchList={currentMatchList}
            matchSettings={matchSettings}
          />
        )



      case 'finance-control':
        console.log("renderContent: Case 'finance-control' ativado.", { matchSettings });
        return (
          <FinanceControl
            onAddTransaction={handleAddTransaction}
            matchSettings={matchSettings}
          />
        )

      case 'transparency-portal':
        console.log("renderContent: Case 'transparency-portal' ativado.");
        return <TransparencyPortal />

      case 'members':
        console.log("renderContent: Case 'members' ativado.", { currentUser, users });
        return (
          <MembersView
            currentUser={currentUser}
            users={users}
            onUserUpdate={() => {
              // Recarregar usuários quando houver atualização
              userService.getAllUsers().then(setUsers)
            }}
            matchSettings={matchSettings}
          />
        )

      default:
        console.warn("renderContent: View desconhecida ou não implementada:", viewToRender);
        return <div className="text-center text-muted-foreground p-8">Conteúdo não disponível para esta aba.</div>;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-black to-gray-800 text-foreground pb-20">
      {saveMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-green-600 text-white px-4 py-2 rounded-md shadow-lg animate-bounce">
          {saveMessage}
        </div>
      )}

      {/* Header */}
      <header className="bg-card/95 backdrop-blur-sm border-b border-border/50 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Meia Boca Fut 7" className="w-10 h-10" />
          <h1 className="text-xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
            Meia Boca Fut 7 - Temporada {new Date().getFullYear()}
          </h1>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sair
        </Button>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4 overflow-auto">
        {renderContent()}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-sm border-t border-border/50 px-4 py-2 z-40">
        <div className="flex justify-around items-center max-w-md mx-auto">
          {/* Início */}
          <button
            onClick={() => setCurrentView('home')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              currentView === 'home' 
                ? 'text-yellow-400 bg-yellow-400/10' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-xs mt-1">Início</span>
          </button>

          {/* Lista */}
          <button
            onClick={() => setCurrentView('match-list')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              currentView === 'match-list' 
                ? 'text-yellow-400 bg-yellow-400/10' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Calendar className="h-5 w-5" />
            <span className="text-xs mt-1">Lista</span>
          </button>

          {/* Placar (se visível) */}
          {isMatchScoreboardVisible() && (
            <button
              onClick={() => setCurrentView('match-scoreboard')}
              className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                currentView === 'match-scoreboard' 
                  ? 'text-yellow-400 bg-yellow-400/10' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <BarChart3 className="h-5 w-5" />
              <span className="text-xs mt-1">Placar</span>
            </button>
          )}

          {/* Escalação (se for capitão e lista estiver aberta) */}
          {currentUser?.isCaptain && isListOpen && (
            <button
              onClick={() => setCurrentView('team-lineup')}
              className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                currentView === 'team-lineup' 
                  ? 'text-yellow-400 bg-yellow-400/10' 
                  : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="h-5 w-5" />
            <span className="text-xs mt-1">Esc.</span>
          </button>
          )}

          {/* Portal da Transparência */}
          <button
            onClick={() => setCurrentView('transparency-portal')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              currentView === 'transparency-portal' 
                ? 'text-yellow-400 bg-yellow-400/10' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <DollarSign className="h-5 w-5" />
            <span className="text-xs mt-1">Transp.</span>
          </button>

          {/* Ranking */}
          <button
            onClick={() => setCurrentView('ranking')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              currentView === 'ranking' 
                ? 'text-yellow-400 bg-yellow-400/10' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Trophy className="h-5 w-5" />
            <span className="text-xs mt-1">Ranking</span>
          </button>

          {/* Sócios (para todos os usuários) */}
          <button
            onClick={() => setCurrentView('members')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              currentView === 'members' 
                ? 'text-yellow-400 bg-yellow-400/10' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Star className="h-5 w-5 fill-current" />
            <span className="text-xs mt-1">Sócios</span>
          </button>

          {/* Perfil */}
          <button
            onClick={() => setCurrentView('profile')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              currentView === 'profile' 
                ? 'text-yellow-400 bg-yellow-400/10' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Star className="h-5 w-5" />
            <span className="text-xs mt-1">Perfil</span>
          </button>

          {/* Menu Admin/Mais (se admin ou avaliação disponível) */}
          {currentUser.isAdmin && (
            <div className="relative">
              <button
                onClick={() => {
                  if (currentUser.isAdmin) {
                    setShowAdminSubmenu(!showAdminSubmenu)
                  } else if (isEvaluationTabVisible()) {
                    setCurrentView('post-match-evaluation')
                  }
                }}
                className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                  ['settings', 'user-management', 'finance-control', 'post-match-evaluation'].includes(currentView)
                    ? 'text-yellow-400 bg-yellow-400/10' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Settings className="h-5 w-5" />
                <span className="text-xs mt-1">{currentUser.isAdmin ? 'Admin' : 'Avaliar'}</span>
              </button>

              {/* Submenu de Administrador */}
              {currentUser.isAdmin && showAdminSubmenu && (
                <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-card border border-border rounded-lg shadow-lg p-2 min-w-[160px] z-50">
                  <button
                    onClick={() => {
                      setCurrentView('settings')
                      setShowAdminSubmenu(false)
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-accent rounded-md transition-colors flex items-center gap-2"
                  >
                    <Settings className="h-4 w-4" />
                    Configurações
                  </button>
                  <button
                    onClick={() => {
                      setCurrentView('user-management')
                      setShowAdminSubmenu(false)
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-accent rounded-md transition-colors flex items-center gap-2"
                  >
                    <Users className="h-4 w-4" />
                    Gerenciar Usuários
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('finance-control')
                      setShowAdminSubmenu(false)
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-accent rounded-md transition-colors flex items-center gap-2"
                  >
                    <DollarSign className="h-4 w-4" />
                    Financeiro
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* User Management Modal */}
      {currentUser?.isAdmin && (
        <UserManagementModal
          isOpen={showUserManagementModal}
          onClose={() => setShowUserManagementModal(false)}
          matchListService={matchListService}
          userService={userService}
          mainList={currentMatchList?.players || []}
          waitingList={currentMatchList?.waitingList || []}
        />
      )}
    </div>
  )
}

export default MainApp

