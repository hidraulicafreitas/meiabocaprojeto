import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import logo from '../assets/logo.png'

const positions = [
  'Goleiro',
  'Zagueiro',
  'Lateral',
  'Volante',
  'Meia',
  'Atacante'
]

export default function Register({ onRegister, onSwitchToLogin }) {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    birthDate: '',
    position: ''
  })
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const handleInputChange = (field, value) => {
    if (field === 'username') {
      // Convert to lowercase and remove spaces in real-time
      value = value.toLowerCase().replace(/\s/g, '')
    }
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const calculateAge = (birthDate) => {
    const today = new Date()
    const birth = new Date(birthDate)
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    
    return age
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSuccessMessage('') // Clear any previous success message
    
    if (!formData.username || !formData.password || !formData.name || !formData.birthDate || !formData.position) {
      setError('Por favor, preencha todos os campos obrigatórios')
      return
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('As senhas não coincidem')
      return
    }
    
    if (formData.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres')
      return
    }

    if (formData.username.includes(' ') || formData.username !== formData.username.toLowerCase()) {
      setError('O usuário deve ser em letras minúsculas e sem espaços.')
      return
    }

    const age = calculateAge(formData.birthDate)
    if (age < 16) {
      setError('Você deve ter pelo menos 16 anos para se cadastrar')
      return
    }

    setError('')

    try {
      const result = await onRegister({ ...formData, age })
      if (result.success) {
        setSuccessMessage('Usuário criado com sucesso! Você pode fazer login agora.')
        // Redirecionar para a tela de login após um pequeno atraso para o usuário ver a mensagem
        setTimeout(() => {
          onSwitchToLogin()
        }, 2000) // 2 segundos de atraso
      } else {
        setError(result.error || 'Erro ao criar usuário')
      }
    } catch (error) {
      console.error('Erro no registro:', error)
      setError('Erro ao criar usuário')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <Card className="w-full max-w-md bg-card/95 backdrop-blur-sm border-border/50">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <img src={logo} alt="Meia Boca Fut 7" className="w-20 h-20 object-contain" />
          </div>
          <CardTitle className="text-xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
            Meia Boca Fut 7
          </CardTitle>
          <CardDescription className="text-muted-foreground">Crie sua conta</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-foreground">Usuário *</Label>
              <Input
                id="username"
                type="text"
                placeholder="Digite seu usuário"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="name" className="text-foreground">Nome Completo *</Label>
              <Input
                id="name"
                type="text"
                placeholder="Digite seu nome completo"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="birthDate" className="text-foreground">Data de Nascimento *</Label>
              <Input
                id="birthDate"
                type="date"
                value={formData.birthDate}
                onChange={(e) => handleInputChange('birthDate', e.target.value)}
                className="bg-input border-border text-foreground"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="position" className="text-foreground">Posição *</Label>
              <Select onValueChange={(value) => handleInputChange('position', value)}>
                <SelectTrigger className="bg-input border-border text-foreground">
                  <SelectValue placeholder="Selecione sua posição" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  {positions.map((position) => (
                    <SelectItem key={position} value={position} className="text-foreground hover:bg-accent">
                      {position}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground">Senha *</Label>
              <Input
                id="password"
                type="password"
                placeholder="Digite sua senha (min. 6 caracteres)"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-foreground">Confirmar Senha *</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirme sua senha"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            
            {error && (
              <div className="text-red-400 text-sm text-center">{error}</div>
            )}
            {successMessage && (
              <div className="text-green-400 text-sm text-center">{successMessage}</div>
            )}
            
            <Button type="submit" className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-semibold">
              Cadastrar
            </Button>
            
            <div className="text-center">
              <Button
                type="button"
                variant="link"
                onClick={onSwitchToLogin}
                className="text-yellow-400 hover:text-yellow-300"
              >
                Já tem conta? Faça login
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}



