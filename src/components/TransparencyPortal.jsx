import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Receipt,
  PiggyBank,
  Eye
} from 'lucide-react'
import { financeService } from '../lib/firestoreService'

const TransparencyPortal = () => {
  const [transactions, setTransactions] = useState([])
  const [balance, setBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [last7DaysTransactions, setLast7DaysTransactions] = useState([])

  // Carregar dados financeiros
  useEffect(() => {
    const loadFinances = async () => {
      try {
        setLoading(true)
        const allTransactions = await financeService.getTransactions()
        setTransactions(allTransactions)
        
        const currentBalance = await financeService.getCurrentBalance()
        setBalance(currentBalance)

        // Filtrar transações dos últimos 7 dias
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
        
        const recentTransactions = allTransactions.filter(transaction => {
          const transactionDate = new Date(
            transaction.createdAt?.seconds 
              ? transaction.createdAt.seconds * 1000 
              : transaction.createdAt
          )
          return transactionDate >= sevenDaysAgo
        })
        
        setLast7DaysTransactions(recentTransactions)
      } catch (error) {
        console.error('Erro ao carregar finanças:', error)
      } finally {
        setLoading(false)
      }
    }

    loadFinances()
  }, [])

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Data não disponível'
    
    try {
      // Se for um timestamp do Firebase
      if (dateString.seconds) {
        return new Date(dateString.seconds * 1000).toLocaleDateString('pt-BR')
      }
      // Se for uma string de data
      return new Date(dateString).toLocaleDateString('pt-BR')
    } catch (error) {
      return 'Data inválida'
    }
  }

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'payment':
        return <DollarSign className="w-4 h-4" />
      case 'field_rent':
        return <Receipt className="w-4 h-4" />
      case 'equipment':
        return <PiggyBank className="w-4 h-4" />
      default:
        return <Calendar className="w-4 h-4" />
    }
  }

  const getCategoryLabel = (category) => {
    switch (category) {
      case 'payment':
        return 'Pagamento de Jogador'
      case 'field_rent':
        return 'Aluguel do Campo'
      case 'equipment':
        return 'Equipamentos'
      case 'other':
        return 'Outros'
      default:
        return category
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-xl text-yellow-400 font-semibold">Carregando dados financeiros...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-2xl text-center bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <DollarSign className="w-6 h-6 text-yellow-500" />
              Portal da Transparência
            </CardTitle>
            <p className="text-center text-muted-foreground">
              Acompanhe a situação financeira do grupo
            </p>
          </CardHeader>
        </Card>

        {/* Saldo Atual */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardContent className="p-8 text-center">
            <div className="mb-4">
              <Eye className="w-12 h-12 text-yellow-400 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-foreground">Saldo Atual do Caixa</h3>
            </div>
            <div className={`text-4xl font-bold mb-2 ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(balance)}
            </div>
            <div className="text-sm text-muted-foreground">
              Atualizado em tempo real
            </div>
          </CardContent>
        </Card>

        {/* Resumo dos Últimos 7 Dias */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Entradas dos Últimos 7 Dias */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-green-400 mb-2">
                {formatCurrency(
                  last7DaysTransactions
                    .filter(t => t.type === 'income')
                    .reduce((sum, t) => sum + t.amount, 0)
                )}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Entradas (Últimos 7 dias)
              </div>
            </CardContent>
          </Card>

          {/* Saídas dos Últimos 7 Dias */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-red-400 mb-2">
                {formatCurrency(
                  last7DaysTransactions
                    .filter(t => t.type === 'expense')
                    .reduce((sum, t) => sum + t.amount, 0)
                )}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                <TrendingDown className="w-4 h-4" />
                Saídas (Últimos 7 dias)
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lançamentos dos Últimos 7 Dias */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-lg text-yellow-400 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Lançamentos dos Últimos 7 Dias
            </CardTitle>
          </CardHeader>
          <CardContent>
            {last7DaysTransactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma movimentação nos últimos 7 dias
              </div>
            ) : (
              <div className="space-y-3">
                {last7DaysTransactions.map((transaction) => (
                  <div 
                    key={transaction.id} 
                    className="flex items-center justify-between p-4 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className={`p-2 rounded-full ${
                        transaction.type === 'income' 
                          ? 'bg-green-500/20 text-green-400' 
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {transaction.type === 'income' ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                      </div>
                      
                      <div className="flex-1">
                        <div className="font-semibold text-foreground">
                          {transaction.description}
                        </div>
                        <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            {getCategoryIcon(transaction.category)}
                            <span>{getCategoryLabel(transaction.category)}</span>
                          </div>
                          <div className="text-xs">
                            {formatDate(transaction.createdAt)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className={`text-lg font-bold ${
                          transaction.type === 'income' ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {transaction.type === 'income' ? 'Entrada' : 'Saída'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Informações Adicionais */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardContent className="p-6">
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <div className="flex items-center justify-center gap-2 text-blue-300 mb-2">
                <Eye className="w-5 h-5" />
                <span className="font-semibold">Transparência Total</span>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Este portal permite que todos os membros do grupo acompanhem a movimentação financeira, 
                garantindo total transparência na gestão dos recursos.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default TransparencyPortal

