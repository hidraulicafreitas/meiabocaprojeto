import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Configuração do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBeIo-dkp9iGvtNe4iR-rT-4HyMlfJvLsc",
  authDomain: "meiabocafut7-6a193.firebaseapp.com",
  projectId: "meiabocafut7-6a193",
  storageBucket: "meiabocafut7-6a193.firebasestorage.app",
  messagingSenderId: "381280203099",
  appId: "1:381280203099:web:6cafbeeb8902b97374ea7e",
  measurementId: "G-RT5072J7SV"
}

// Inicializar Firebase
const app = initializeApp(firebaseConfig)

// Inicializar serviços
export const auth = getAuth(app)
export const db = getFirestore(app)

export default app

