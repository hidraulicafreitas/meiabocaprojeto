import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updatePassword, // Importar updatePassword
  reauthenticateWithCredential, // Importar reauthenticateWithCredential
  EmailAuthProvider // Importar EmailAuthProvider
} from 'firebase/auth'
import { doc, setDoc, getDoc, updateDoc, deleteDoc, getDocs, collection } from 'firebase/firestore'
import { auth, db } from './firebase'

// Mapeamento de posições para URLs de imagem padrão
const getProfileImageUrlByPosition = (position) => {
  // Usar apenas a imagem padrão para todas as posições - sem storage
  return null // Não usar URLs de imagem
}

// Registrar novo usuário
export const registerUser = async (userData) => {
  try {
    // Criar usuário no Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      `${userData.username}@meiabocafut7.com`, // Email fictício baseado no username
      userData.password
    )

    const user = userCredential.user

    // Salvar dados adicionais no Firestore
    await setDoc(doc(db, 'users', user.uid), {
      username: userData.username,
      password: userData.password, // Adicionando campo password para consulta se necessário
      name: userData.name,
      position: userData.position,
      birthDate: userData.birthDate,
      age: userData.age,
      isAdmin: false,
      stats: {
        totalGames: 0,
        totalGoals: 0,
        totalAssists: 0,
        totalSaves: 0,
        totalRating: 0,
        monthlyGames: 0,
        monthlyGoals: 0,
        monthlyAssists: 0,
        monthlySaves: 0,
        monthlyRating: 0
      },
      createdAt: new Date()
    })

    return { success: true, user: user }
  } catch (error) {
    console.error('Erro ao registrar usuário:', error)
    return { success: false, error: error.message }
  }
}

// Fazer login
export const loginUser = async (username, password) => {
  try {
    // Processar o username para garantir consistência com o registro
    const processedUsername = username.toLowerCase().replace(/\s/g, '')

    const userCredential = await signInWithEmailAndPassword(
      auth,
      `${processedUsername}@meiabocafut7.com`,
      password
    )

    const user = userCredential.user

    // Buscar dados adicionais do usuário
    const userDoc = await getDoc(doc(db, 'users', user.uid))
    const userData = userDoc.data()

    return {
      success: true,
      user: {
        id: user.uid,
        email: user.email,
        ...userData,
        isAdmin: userData.isAdmin || false
      }
    }
  } catch (error) {
    console.error('Erro ao fazer login:', error)
    return { success: false, error: error.message }
  }
}

// Fazer logout
export const logoutUser = async () => {
  try {
    await signOut(auth)
    return { success: true }
  } catch (error) {
    console.error('Erro ao fazer logout:', error)
    return { success: false, error: error.message }
  }
}

// Atualizar perfil do usuário
export const updateUserProfile = async (userId, profileData) => {
  try {
    // Atualizar dados no Firestore
    const updateData = {
      name: profileData.name,
      position: profileData.position,
      birthDate: profileData.birthDate,
      profileImageUrl: profileData.profileImageUrl || ''
    }

    await updateDoc(doc(db, 'users', userId), updateData)

    return { success: true }
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error)
    return { success: false, error: error.message }
  }
}

// Alterar senha do usuário logado
export const changeUserPassword = async (oldPassword, newPassword) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Nenhum usuário logado.');
  }

  const credential = EmailAuthProvider.credential(user.email, oldPassword);

  try {
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    return { success: true };
  } catch (error) {
    console.error('Erro ao alterar a senha:', error);
    throw error;
  }
};

// Atualizar estatísticas do usuário (apenas admin)
export const updateUserStats = async (userId, stats) => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      stats: stats
    })

    return { success: true }
  } catch (error) {
    console.error('Erro ao atualizar estatísticas:', error)
    return { success: false, error: error.message }
  }
}

// Funções para CRUD de usuários (Admin)
export const getAllUsers = async () => {
  try {
    const usersCollection = collection(db, 'users');
    const userSnapshot = await getDocs(usersCollection);
    const usersList = userSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    return { success: true, users: usersList };
  } catch (error) {
    console.error('Erro ao buscar todos os usuários:', error);
    return { success: false, error: error.message };
  }
};

export const updateUserByAdmin = async (userId, userData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, userData);
    return { success: true };
  } catch (error) {
    console.error('Erro ao atualizar usuário pelo admin:', error);
    return { success: false, error: error.message };
  }
};

export const updateUserStatsByAdmin = async (userId, statsData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { stats: statsData });
    return { success: true };
  } catch (error) {
    console.error('Erro ao atualizar estatísticas pelo admin:', error);
    return { success: false, error: error.message };
  }
};

export const deleteUserByAdmin = async (userId) => {
  try {
    // Deletar usuário do Firestore
    await deleteDoc(doc(db, 'users', userId));
    
    // Deletar todas as estatísticas relacionadas ao usuário
    // Buscar e deletar avaliações onde o usuário é o avaliador
    const evaluationsQuery = query(collection(db, 'evaluations'), where('playerId', '==', userId));
    const evaluationsSnapshot = await getDocs(evaluationsQuery);
    
    const deletePromises = [];
    evaluationsSnapshot.forEach((evalDoc) => {
      deletePromises.push(deleteDoc(evalDoc.ref));
    });
    
    // Buscar e deletar avaliações onde o usuário foi avaliado
    const receivedEvaluationsQuery = query(collection(db, 'evaluations'));
    const receivedEvaluationsSnapshot = await getDocs(receivedEvaluationsQuery);
    
    receivedEvaluationsSnapshot.forEach((evalDoc) => {
      const evalData = evalDoc.data();
      if (evalData.ratings && evalData.ratings[userId]) {
        // Remover a avaliação deste usuário das avaliações de outros
        const updatedRatings = { ...evalData.ratings };
        delete updatedRatings[userId];
        deletePromises.push(updateDoc(evalDoc.ref, { ratings: updatedRatings }));
      }
    });
    
    // Buscar e deletar estatísticas de placar
    const scoreboardQuery = query(collection(db, 'scoreboard'));
    const scoreboardSnapshot = await getDocs(scoreboardQuery);
    
    scoreboardSnapshot.forEach((scoreDoc) => {
      const scoreData = scoreDoc.data();
      
      // Remover gols do usuário
      if (scoreData.goals) {
        const filteredGoals = scoreData.goals.filter(goal => goal.playerId !== userId);
        if (filteredGoals.length !== scoreData.goals.length) {
          deletePromises.push(updateDoc(scoreDoc.ref, { goals: filteredGoals }));
        }
      }
      
      // Remover assistências do usuário
      if (scoreData.assists) {
        const filteredAssists = scoreData.assists.filter(assist => assist.playerId !== userId);
        if (filteredAssists.length !== scoreData.assists.length) {
          deletePromises.push(updateDoc(scoreDoc.ref, { assists: filteredAssists }));
        }
      }
    });
    
    // Remover usuário de listas de partidas
    const matchListQuery = query(collection(db, 'matchList'));
    const matchListSnapshot = await getDocs(matchListQuery);
    
    matchListSnapshot.forEach((matchDoc) => {
      const matchData = matchDoc.data();
      if (matchData.players) {
        const filteredPlayers = matchData.players.filter(player => player.id !== userId);
        if (filteredPlayers.length !== matchData.players.length) {
          deletePromises.push(updateDoc(matchDoc.ref, { players: filteredPlayers }));
        }
      }
    });
    
    // Remover usuário de escalações
    const lineupQuery = query(collection(db, 'lineup'));
    const lineupSnapshot = await getDocs(lineupQuery);
    
    lineupSnapshot.forEach((lineupDoc) => {
      const lineupData = lineupDoc.data();
      let needsUpdate = false;
      const updates = {};
      
      if (lineupData.brazukasTeam) {
        const filteredBrazukas = lineupData.brazukasTeam.filter(player => player.id !== userId);
        if (filteredBrazukas.length !== lineupData.brazukasTeam.length) {
          updates.brazukasTeam = filteredBrazukas;
          needsUpdate = true;
        }
      }
      
      if (lineupData.hermanosTeam) {
        const filteredHermanos = lineupData.hermanosTeam.filter(player => player.id !== userId);
        if (filteredHermanos.length !== lineupData.hermanosTeam.length) {
          updates.hermanosTeam = filteredHermanos;
          needsUpdate = true;
        }
      }
      
      if (lineupData.availablePlayers) {
        const filteredAvailable = lineupData.availablePlayers.filter(player => player.id !== userId);
        if (filteredAvailable.length !== lineupData.availablePlayers.length) {
          updates.availablePlayers = filteredAvailable;
          needsUpdate = true;
        }
      }
      
      if (needsUpdate) {
        deletePromises.push(updateDoc(lineupDoc.ref, updates));
      }
    });
    
    // Executar todas as operações de exclusão
    await Promise.all(deletePromises);
    
    console.log(`Usuário ${userId} e todas as suas estatísticas foram excluídos permanentemente.`);
    return { success: true };
  } catch (error) {
    console.error('Erro ao deletar usuário e estatísticas pelo admin:', error);
    return { success: false, error: error.message };
  }
};

export const adminChangeUserPassword = async (userId, newPassword) => {
  // Esta função exigiria o SDK Admin do Firebase, que só pode ser executado em um ambiente de servidor (Node.js, Cloud Functions).
  // Não é possível alterar a senha de outro usuário diretamente do cliente por segurança.
  // Para implementar isso, você precisaria de uma Cloud Function que o admin chamaria.
  console.warn('adminChangeUserPassword: Esta função requer uma Cloud Function para ser segura e funcional.');
  throw new Error('Alteração de senha de outro usuário via admin não implementada no cliente por segurança. Requer Cloud Function.');
};








