import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  setDoc,
  limit,
  increment
} from 'firebase/firestore'
import { db } from './firebase'
import { getProfileImageByPosition } from './playerImages'

// Coleções
const COLLECTIONS = {
  USERS: 'users',
  MATCHES: 'matches',
  MATCH_LISTS: 'matchLists',
  STATS: 'stats',
  SETTINGS: 'settings',
  FINANCES: 'finances',
  EVALUATIONS: 'evaluations',
  MATCH_STATS: 'matchStats',
  PODIUM: 'podium',
  LINEUPS: 'lineups',
  SCOREBOARDS: 'scoreboards',
  LINEUP_CHAT: 'lineupChat'
}

// Controle de listeners ativos para evitar duplicações
const activeListeners = new Map()

// Função para gerenciar listeners únicos
const createUniqueListener = (key, listenerFunction) => {
  if (activeListeners.has(key)) {
    const existingUnsubscribe = activeListeners.get(key)
    existingUnsubscribe()
    activeListeners.delete(key)
  }
  
  const unsubscribe = listenerFunction()
  
  activeListeners.set(key, unsubscribe)
  
  return () => {
    if (activeListeners.has(key)) {
      const storedUnsubscribe = activeListeners.get(key)
      storedUnsubscribe()
      activeListeners.delete(key)
    }
  }
}

// Serviços de Usuários
export const userService = {
  async createUser(userData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.USERS), {
        ...userData,
        isMember: userData.isMember || false,
        memberExpirationDate: userData.memberExpirationDate || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      return { id: docRef.id, ...userData }
    } catch (error) {
      console.error('Erro ao criar usuário:', error)
      throw error
    }
  },

  async getUserByUsername(username) {
    try {
      const q = query(collection(db, COLLECTIONS.USERS), where('username', '==', username))
      const querySnapshot = await getDocs(q)

      if (querySnapshot.empty) {
        return null
      }

      const doc = querySnapshot.docs[0]
      return { id: doc.id, ...doc.data() }
    } catch (error) {
      console.error('Erro ao buscar usuário:', error)
      throw error
    }
  },

  async getUserByUid(uid) {
    try {
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, uid))
      if (userDoc.exists()) {
        return { id: userDoc.id, ...userDoc.data() }
      } else {
        return null
      }
    } catch (error) {
      console.error('Erro ao buscar usuário por UID:', error)
      throw error
    }
  },

  async getAllUsers() {
    try {
      const querySnapshot = await getDocs(collection(db, COLLECTIONS.USERS))
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar usuários:', error)
      throw error
    }
  },

  async updateUser(userId, userData) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId)
      await updateDoc(userRef, {
        ...userData,
        ...(userData.isMember !== undefined && { isMember: userData.isMember }),
        ...(userData.memberExpirationDate !== undefined && { memberExpirationDate: userData.memberExpirationDate }),
        updatedAt: serverTimestamp()
      })
      return { id: userId, ...userData }
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error)
      throw error
    }
  },

  async deleteGuestUsers() {
    try {
      const now = new Date();
      const q = query(
        collection(db, COLLECTIONS.USERS),
        where("isGuest", "==", true),
        where("createdAt", "<", now)
      );
      const querySnapshot = await getDocs(q);
      const batch = [];
      querySnapshot.docs.forEach((doc) => {
        batch.push(deleteDoc(doc.ref));
      });
      await Promise.all(batch);
      console.log("Usuários convidados com data de criação anterior à data atual excluídos com sucesso.");
      return { success: true };
    } catch (error) {
      console.error("Erro ao excluir usuários convidados:", error);
      throw error;
    }
  },

  async updateMemberStatus(userId, isMember, memberExpirationDate = null) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      await updateDoc(userRef, {
        isMember: isMember,
        memberExpirationDate: memberExpirationDate,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error("Erro ao atualizar status de sócio:", error);
      throw error;
    }
  },

  async checkExpiredMembers() {
    try {
      const now = new Date();
      const q = query(
        collection(db, COLLECTIONS.USERS),
        where("isMember", "==", true)
      );
      const querySnapshot = await getDocs(q);
      
      const expiredMembers = [];
      querySnapshot.docs.forEach((doc) => {
        const userData = doc.data();
        if (userData.memberExpirationDate && new Date(userData.memberExpirationDate) < now) {
          expiredMembers.push({ id: doc.id, ...userData });
        }
      });

      // Atualizar sócios expirados para usuários comuns
      for (const member of expiredMembers) {
        await this.updateMemberStatus(member.id, false, null);
        console.log(`Sócio expirado removido: ${member.name}`);
      }

      return { success: true, expiredCount: expiredMembers.length };
    } catch (error) {
      console.error("Erro ao verificar sócios expirados:", error);
      throw error;
    }
  },

  onUsersChange(callback) {
    return createUniqueListener('users', () => {
      return onSnapshot(
        collection(db, COLLECTIONS.USERS),
        (snapshot) => {
          const users = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(users)
        },
        (error) => {
          console.error('Erro no listener de usuários:', error)
        }
      )
    })
  }
}

// Serviços de Configurações
export const settingsService = {
  async getSettings() {
    try {
      const settingsRef = doc(db, COLLECTIONS.SETTINGS, 'main')
      const settingsDoc = await getDoc(settingsRef)

      if (settingsDoc.exists()) {
        return { id: settingsDoc.id, ...settingsDoc.data() }
      } else {
        const defaultSettings = {
          courtName: 'Arena Fut 7',
          courtAddress: 'Rua do Futebol, 123',
          dayOfWeek: 'Quinta-feira',
          matchTime: '20:00',
          listOpenTime: '18:00',
          listOpenDayOfWeek: 'Segunda-feira',
          maxPlayers: 14,
          maxGoalkeepers: 2,
          matchPrice: 25,
          rentPrice: 200,
          createdAt: serverTimestamp()
        }

        await setDoc(settingsRef, defaultSettings, { merge: true })
        return { id: 'main', ...defaultSettings }
      }
    } catch (error) {
      console.error('Erro ao buscar configurações:', error)
      throw error
    }
  },

  async updateSettings(settings) {
    try {
      const settingsRef = doc(db, COLLECTIONS.SETTINGS, 'main')
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: serverTimestamp()
      }, { merge: true })
      return settings
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error)
      throw error
    }
  },

  async setMatchFinished(isFinished = true) {
    try {
      const settingsRef = doc(db, COLLECTIONS.SETTINGS, 'main')
      await setDoc(settingsRef, {
        isMatchFinished: isFinished,
        matchFinishedAt: isFinished ? serverTimestamp() : null,
        updatedAt: serverTimestamp()
      }, { merge: true })
      return { success: true }
    } catch (error) {
      console.error('Erro ao marcar partida como finalizada:', error)
      throw error
    }
  },

  onSettingsChange(callback) {
    return createUniqueListener('settings', () => {
      const settingsRef = doc(db, COLLECTIONS.SETTINGS, 'main');
      return onSnapshot(
        settingsRef,
        (docSnap) => {
          if (docSnap.exists()) {
            callback({ id: docSnap.id, ...docSnap.data() });
          } else {
            callback(null);
          }
        },
        (error) => {
          console.error('Erro no listener de configurações:', error);
          callback(null);
        }
      );
    });
  }
}

// Serviços de Lista de Partidas
export const matchListService = {
  async createMatchList(data) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.MATCH_LISTS), {
        ...data,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      return { id: docRef.id, ...data }
    } catch (error) {
      console.error('Erro ao criar lista de partida:', error)
      throw error
    }
  },



  async addPlayerToList(userId, playerData) {
    try {
      const currentList = await this.getCurrentMatchList()
      let listId
      let players = []
      let waitingList = []

      if (currentList) {
        listId = currentList.id
        players = currentList.players || []
        waitingList = currentList.waitingList || []
      } else {
        const newList = await this.createMatchList({ players: [], waitingList: [], isOpen: true })
        listId = newList.id
      }

      const isInMainList = players.some(p => p.id === userId)
      const isInWaitList = waitingList.some(p => p.id === userId)

      if (isInMainList || isInWaitList) {
        console.log("Jogador já está na lista.")
        return { success: false, message: "Jogador já está na lista." }
      }

      const cleanPlayerData = {
        id: playerData.id || userId,
        name: playerData.name || '',
        username: playerData.username || '',
        position: playerData.position || '',
        isPaid: playerData.isPaid || playerData.isMember || false,
        isAdmin: playerData.isAdmin || false,
        joinedAt: playerData.joinedAt || Date.now(),
        isGuest: playerData.isGuest || false,
        invitedBy: playerData.invitedBy || null,
        invitedByName: playerData.invitedByName || null,
        originalName: playerData.originalName || null,
        rating: playerData.rating || null,
        profileImageUrl: playerData.profileImageUrl || null
      }

      const currentSettings = await settingsService.getSettings()
      const maxPlayers = currentSettings.maxPlayers || 16
      const maxGoalkeepers = currentSettings.maxGoalkeepers || 2

      const linePlayers = players.filter(p => p.position !== 'Goleiro')
      const goalkeepers = players.filter(p => p.position === 'Goleiro')

      if (cleanPlayerData.position === 'Goleiro') {
        if (goalkeepers.length < maxGoalkeepers) {
          players.push(cleanPlayerData)
        } else {
          waitingList.push(cleanPlayerData)
        }
      } else {
        if (linePlayers.length < maxPlayers) {
          players.push(cleanPlayerData)
        } else {
          waitingList.push(cleanPlayerData)
        }
      }

      const matchListRef = doc(db, COLLECTIONS.MATCH_LISTS, listId)
      await updateDoc(matchListRef, { players, waitingList, updatedAt: serverTimestamp() })
      return { success: true }
    } catch (error) {
      console.error("Erro ao adicionar jogador à lista:", error)
      throw error
    }
  },

  async removePlayerFromList(userId) {
    try {
      const currentList = await this.getCurrentMatchList()
      if (!currentList) {
        return { success: false, message: "Nenhuma lista ativa encontrada." }
      }

      const listId = currentList.id
      let players = currentList.players || []
      let waitingList = currentList.waitingList || []

      const initialPlayersLength = players.length
      const initialWaitingListLength = waitingList.length

      players = players.filter(p => p.id !== userId)
      waitingList = waitingList.filter(p => p.id !== userId)

      if (players.length === initialPlayersLength && waitingList.length === initialWaitingListLength) {
        console.log("Jogador não encontrado na lista.")
        return { success: false, message: "Jogador não encontrado na lista." }
      }

      if (players.length < initialPlayersLength && waitingList.length > 0) {
        const currentSettings = await settingsService.getSettings()
        const maxPlayers = currentSettings.maxPlayers || 16
        const maxGoalkeepers = currentSettings.maxGoalkeepers || 2

        const linePlayersCount = players.filter(p => p.position !== 'Goleiro').length
        const goalkeepersCount = players.filter(p => p.position === 'Goleiro').length

        const promotedGoalkeeperIndex = waitingList.findIndex(p => p.position === 'Goleiro' && goalkeepersCount < maxGoalkeepers)
        if (promotedGoalkeeperIndex !== -1) {
          const promotedPlayer = waitingList.splice(promotedGoalkeeperIndex, 1)[0]
          players.push({ ...promotedPlayer, isPaid: promotedPlayer.position === 'Goleiro' })
        } else {
          const promotedLinePlayerIndex = waitingList.findIndex(p => p.position !== 'Goleiro' && linePlayersCount < maxPlayers)
          if (promotedLinePlayerIndex !== -1) {
            const promotedPlayer = waitingList.splice(promotedLinePlayerIndex, 1)[0]
            players.push({ ...promotedPlayer, isPaid: promotedPlayer.position === 'Goleiro' })
          }
        }
      }

      const matchListRef = doc(db, COLLECTIONS.MATCH_LISTS, listId)
      await updateDoc(matchListRef, { players, waitingList, updatedAt: serverTimestamp() })
      return { success: true }
    } catch (error) {
      console.error("Erro ao remover jogador da lista:", error)
      throw error
    }
  },

  async updatePlayerPayment(userId, isPaid) {
    try {
      const currentList = await this.getCurrentMatchList()
      if (!currentList) {
        return { success: false, message: "Nenhuma lista ativa encontrada." }
      }

      const listId = currentList.id
      let players = currentList.players || []

      const playerIndex = players.findIndex(p => p.id === userId)
      if (playerIndex > -1) {
        players[playerIndex].isPaid = isPaid
      } else {
        return { success: false, message: "Jogador não encontrado na lista principal." }
      }

      const matchListRef = doc(db, COLLECTIONS.MATCH_LISTS, listId)
      await updateDoc(matchListRef, { players, updatedAt: serverTimestamp() })
      return { success: true }
    } catch (error) {
      console.error("Erro ao atualizar pagamento do jogador:", error)
      throw error
    }
  },

  async togglePlayerPaymentStatus(playerId) {
    try {
      const currentList = await this.getCurrentMatchList()
      if (!currentList) {
        return { success: false, message: "Nenhuma lista ativa encontrada." }
      }

      const listId = currentList.id
      let players = currentList.players || []

      const playerIndex = players.findIndex(p => p.id === playerId)
      if (playerIndex > -1) {
        const player = players[playerIndex]
        const newPaymentStatus = !player.isPaid
        players[playerIndex].isPaid = newPaymentStatus

        const matchListRef = doc(db, COLLECTIONS.MATCH_LISTS, listId)
        await updateDoc(matchListRef, { players, updatedAt: serverTimestamp() })

        // Obter o preço do jogo das configurações
        const settings = await settingsService.getSettings()
        const matchPrice = settings.matchPrice || 0

        if (newPaymentStatus) {
          // Se o jogador foi marcado como pago, adicionar transação
          await financeService.addTransaction({
            amount: matchPrice,
            description: `Pagamento de jogo - ${player.name}`,
            type: 'income',
            category: 'pagamento jogo',
            playerId: player.id,
            playerName: player.name,
            isAutoGenerated: true // Para identificar transações automáticas
          })
        } else {
          // Se o jogador foi desmarcado como pago, remover a transação correspondente
          await financeService.removeTransactionByPlayer(player.id, matchPrice)
        }

        return { success: true }
      } else {
        return { success: false, message: "Jogador não encontrado na lista principal." }
      }
    } catch (error) {
      console.error("Erro ao alternar status de pagamento do jogador:", error)
      throw error
    }
  },

  async getCurrentMatchList() {
    try {
      const q = query(
        collection(db, COLLECTIONS.MATCH_LISTS),
        where("isActive", "==", true),
        limit(1)
      )
      const querySnapshot = await getDocs(q)
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0]
        return { id: doc.id, ...doc.data() }
      } else {
        return null
      }
    } catch (error) {
      console.error("Erro ao buscar lista de partida atual:", error)
      throw error
    }
  },

  onMatchListChange(callback) {
    return createUniqueListener('matchList', () => {
      const q = query(
        collection(db, COLLECTIONS.MATCH_LISTS),
        where("isActive", "==", true),
        limit(1)
      )
      return onSnapshot(
        q,
        (snapshot) => {
          if (!snapshot.empty) {
            const doc = snapshot.docs[0]
            callback({ id: doc.id, ...doc.data() })
          } else {
            callback(null)
          }
        },
        (error) => {
          console.error('Erro no listener da lista de partida:', error)
        }
      )
    })
  }
}

// Serviços de Estatísticas
export const statsService = {
  async getPlayerStats(playerId) {
    try {
      const statsRef = doc(db, COLLECTIONS.STATS, playerId)
      const statsDoc = await getDoc(statsRef)
      if (statsDoc.exists()) {
        return { id: statsDoc.id, ...statsDoc.data() }
      } else {
        return null
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas do jogador:', error)
      throw error
    }
  },

  async updatePlayerStats(playerId, statsData) {
    try {
      const statsRef = doc(db, COLLECTIONS.STATS, playerId)
      await setDoc(statsRef, { ...statsData, updatedAt: serverTimestamp() }, { merge: true })
      return { id: playerId, ...statsData }
    } catch (error) {
      console.error('Erro ao atualizar estatísticas do jogador:', error)
      throw error
    }
  },

  async getMatchStats(matchId) {
    try {
      const matchStatsRef = doc(db, COLLECTIONS.MATCH_STATS, matchId)
      const matchStatsDoc = await getDoc(matchStatsRef)
      if (matchStatsDoc.exists()) {
        return { id: matchStatsDoc.id, ...matchStatsDoc.data() }
      } else {
        return null
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas da partida:', error)
      throw error
    }
  },

  async updateMatchStats(matchId, statsData) {
    try {
      const matchStatsRef = doc(db, COLLECTIONS.MATCH_STATS, matchId)
      await setDoc(matchStatsRef, { ...statsData, updatedAt: serverTimestamp() }, { merge: true })
      return { id: matchId, ...statsData }
    } catch (error) {
      console.error('Erro ao atualizar estatísticas da partida:', error)
      throw error
    }
  },

  async approveStats(matchId, userId) {
    try {
      const matchStatsRef = doc(db, COLLECTIONS.MATCH_STATS, matchId)
      await updateDoc(matchStatsRef, {
        [`approvedBy.${userId}`]: true,
        updatedAt: serverTimestamp()
      })
      return { success: true }
    } catch (error) {
      console.error('Erro ao aprovar estatísticas:', error)
      throw error
    }
  },

  async getPendingStatsApprovals() {
    try {
      const q = query(
        collection(db, COLLECTIONS.MATCH_STATS),
        where("isApproved", "==", false)
      )
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar aprovações pendentes:', error)
      throw error
    }
  },

  onMatchStatsChange(callback) {
    return createUniqueListener('matchStats', () => {
      return onSnapshot(
        collection(db, COLLECTIONS.MATCH_STATS),
        (snapshot) => {
          const matchStats = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(matchStats)
        },
        (error) => {
          console.error('Erro no listener de estatísticas da partida:', error)
        }
      )
    })
  }
}

// Serviços de Finanças
export const financeService = {
  async addTransaction(transactionData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.FINANCES), {
        ...transactionData,
        createdAt: serverTimestamp()
      })
      return { id: docRef.id, ...transactionData }
    } catch (error) {
      console.error('Erro ao adicionar transação:', error)
      throw error
    }
  },

  async getTransactions() {
    try {
      const q = query(collection(db, COLLECTIONS.FINANCES), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar transações:', error)
      throw error
    }
  },

  async removeTransaction(transactionId) {
    try {
      await deleteDoc(doc(db, COLLECTIONS.FINANCES, transactionId))
      return { success: true }
    } catch (error) {
      console.error('Erro ao remover transação:', error)
      throw error
    }
  },

  async removeTransactionByPlayer(playerId, amount) {
    try {
      const q = query(
        collection(db, COLLECTIONS.FINANCES),
        where("playerId", "==", playerId),
        where("amount", "==", amount),
        where("category", "==", "pagamento jogo"),
        where("isAutoGenerated", "==", true),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const docToRemove = querySnapshot.docs[0];
        await deleteDoc(docToRemove.ref);
        console.log(`Transação de pagamento de jogo para ${playerId} no valor de ${amount} removida.`);
        return { success: true };
      } else {
        console.log(`Nenhuma transação de pagamento de jogo encontrada para ${playerId} no valor de ${amount}.`);
        return { success: false, message: "Nenhuma transação encontrada." };
      }
    } catch (error) {
      console.error("Erro ao remover transação por jogador:", error);
      throw error;
    }
  },

  onTransactionsChange(callback) {
    return createUniqueListener('transactions', () => {
      const q = query(collection(db, COLLECTIONS.FINANCES), orderBy('createdAt', 'desc'))
      return onSnapshot(
        q,
        (snapshot) => {
          const transactions = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(transactions)
        },
        (error) => {
          console.error('Erro no listener de transações:', error)
        }
      )
    })
  }
}

// Serviços de Avaliações
export const evaluationService = {
  async addEvaluation(evaluationData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.EVALUATIONS), {
        ...evaluationData,
        createdAt: serverTimestamp()
      })
      return { id: docRef.id, ...evaluationData }
    } catch (error) {
      console.error('Erro ao adicionar avaliação:', error)
      throw error
    }
  },

  async getEvaluations() {
    try {
      const q = query(collection(db, COLLECTIONS.EVALUATIONS), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar avaliações:', error)
      throw error
    }
  },

  onEvaluationsChange(callback) {
    return createUniqueListener('evaluations', () => {
      const q = query(collection(db, COLLECTIONS.EVALUATIONS), orderBy('createdAt', 'desc'))
      return onSnapshot(
        q,
        (snapshot) => {
          const evaluations = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(evaluations)
        },
        (error) => {
          console.error('Erro no listener de avaliações:', error)
        }
      )
    })
  }
}

// Serviços de Pódio
export const podiumService = {
  async addPodiumEntry(podiumData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.PODIUM), {
        ...podiumData,
        createdAt: serverTimestamp()
      })
      return { id: docRef.id, ...podiumData }
    } catch (error) {
      console.error('Erro ao adicionar entrada no pódio:', error)
      throw error
    }
  },

  async getPodiumEntries() {
    try {
      const q = query(collection(db, COLLECTIONS.PODIUM), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar entradas do pódio:', error)
      throw error
    }
  },

  onPodiumEntriesChange(callback) {
    return createUniqueListener('podiumEntries', () => {
      const q = query(collection(db, COLLECTIONS.PODIUM), orderBy('createdAt', 'desc'))
      return onSnapshot(
        q,
        (snapshot) => {
          const entries = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(entries)
        },
        (error) => {
          console.error('Erro no listener de entradas do pódio:', error)
        }
      )
    })
  }
}

// Serviços de Escalações
export const lineupService = {
  async saveLineup(lineupData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.LINEUPS), {
        ...lineupData,
        createdAt: serverTimestamp()
      })
      return { id: docRef.id, ...lineupData }
    } catch (error) {
      console.error('Erro ao salvar escalação:', error)
      throw error
    }
  },

  async getLineups() {
    try {
      const q = query(collection(db, COLLECTIONS.LINEUPS), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar escalações:', error)
      throw error
    }
  },

  onLineupsChange(callback) {
    return createUniqueListener('lineups', () => {
      const q = query(collection(db, COLLECTIONS.LINEUPS), orderBy('createdAt', 'desc'))
      return onSnapshot(
        q,
        (snapshot) => {
          const lineups = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(lineups)
        },
        (error) => {
          console.error('Erro no listener de escalações:', error)
        }
      )
    })
  }
}

// Serviços de Placar
export const scoreboardService = {
  async saveScoreboard(scoreboardData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.SCOREBOARDS), {
        ...scoreboardData,
        createdAt: serverTimestamp()
      })
      return { id: docRef.id, ...scoreboardData }
    } catch (error) {
      console.error('Erro ao salvar placar:', error)
      throw error
    }
  },

  async getScoreboards() {
    try {
      const q = query(collection(db, COLLECTIONS.SCOREBOARDS), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar placares:', error)
      throw error
    }
  },

  onScoreboardsChange(callback) {
    return createUniqueListener('scoreboards', () => {
      const q = query(collection(db, COLLECTIONS.SCOREBOARDS), orderBy('createdAt', 'desc'))
      return onSnapshot(
        q,
        (snapshot) => {
          const scoreboards = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(scoreboards)
        },
        (error) => {
          console.error('Erro no listener de placares:', error)
        }
      )
    })
  }
}

// Serviços de Chat da Escalação
export const lineupChatService = {
  async addMessage(messageData) {
    try {
      const docRef = await addDoc(collection(db, COLLECTIONS.LINEUP_CHAT), {
        ...messageData,
        createdAt: serverTimestamp()
      })
      return { id: docRef.id, ...messageData }
    } catch (error) {
      console.error('Erro ao adicionar mensagem ao chat:', error)
      throw error
    }
  },

  async getMessages() {
    try {
      const q = query(collection(db, COLLECTIONS.LINEUP_CHAT), orderBy('createdAt', 'asc'))
      const querySnapshot = await getDocs(q)
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Erro ao buscar mensagens do chat:', error)
      throw error
    }
  },

  onMessagesChange(callback) {
    return createUniqueListener('lineupChat', () => {
      const q = query(collection(db, COLLECTIONS.LINEUP_CHAT), orderBy('createdAt', 'asc'))
      return onSnapshot(
        q,
        (snapshot) => {
          const messages = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          callback(messages)
        },
        (error) => {
          console.error('Erro no listener de mensagens do chat:', error)
        }
      )
    })
  }
}


