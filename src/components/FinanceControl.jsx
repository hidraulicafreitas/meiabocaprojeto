import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Plus,
  Minus,
  Calendar,
  Receipt,
  PiggyBank,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle2,
  X
} from 'lucide-react'
import { financeService } from '../lib/firestoreService'

const FinanceControl = ({ onAddTransaction, matchSettings }) => {
  const [transactions, setTransactions] = useState([])
  const [balance, setBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [transactionsPerPage] = useState(10)
  const [formData, setFormData] = useState({
    type: 'income',
    amount: '',
    description: '',
    category: 'payment'
  })
  
  const [debts, setDebts] = useState([])
  const [showDebtManagement, setShowDebtManagement] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [selectedDebt, setSelectedDebt] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [isTotalPayment, setIsTotalPayment] = useState(true)
  const [showCreateDebtModal, setShowCreateDebtModal] = useState(false)
  const [showEditDebtModal, setShowEditDebtModal] = useState(false)
  const [editingDebt, setEditingDebt] = useState(null)
  const [debtFormData, setDebtFormData] = useState({
    playerName: '',
    amount: '',
    description: ''
  })

  // Carregar transações
  useEffect(() => {
    let unsubscribe

    const loadFinances = async () => {
      try {
        setLoading(true)
        const allTransactions = await financeService.getTransactions()
        setTransactions(allTransactions)
        
        const currentBalance = await financeService.getCurrentBalance()
        setBalance(currentBalance)
      } catch (error) {
        console.error('Erro ao carregar finanças:', error)
      } finally {
        setLoading(false)
      }
    }

    loadFinances()
    loadDebts()

    // Pequeno delay para evitar múltiplas conexões simultâneas
    const timeoutId = setTimeout(() => {
      // Escutar mudanças em tempo real
      unsubscribe = financeService.onTransactionsChange((updatedTransactions) => {
        setTransactions(updatedTransactions)
        
        // Recalcular saldo
        const newBalance = updatedTransactions.reduce((acc, transaction) => {
          return transaction.type === 'income' 
            ? acc + transaction.amount 
            : acc - transaction.amount
        }, 0)
        setBalance(newBalance)
      })
    }, 300)

    return () => {
      clearTimeout(timeoutId)
      if (unsubscribe) unsubscribe()
    }
  }, [])

  const loadDebts = async () => {
    try {
      const pendingDebts = await financeService.getAllPendingDebts()
      setDebts(pendingDebts)
    } catch (error) {
      console.error('Erro ao carregar dívidas:', error)
    }
  }

  const handleCreateDebt = async () => {
    if (!debtFormData.playerName || !debtFormData.amount) {
      alert('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const debtData = {
        playerName: debtFormData.playerName,
        amount: parseFloat(debtFormData.amount),
        description: debtFormData.description || 'Dívida Manual',
        status: 'pending',
        paidAmount: 0
      }

      await financeService.addDebt(debtData)
      setDebtFormData({ playerName: '', amount: '', description: '' })
      setShowCreateDebtModal(false)
      loadDebts()
      alert('Dívida criada com sucesso!')
    } catch (error) {
      console.error('Erro ao criar dívida:', error)
      alert('Erro ao criar dívida')
    }
  }

  const handleEditDebt = async () => {
    if (!editingDebt || !debtFormData.playerName || !debtFormData.amount) {
      alert('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const debtData = {
        playerName: debtFormData.playerName,
        amount: parseFloat(debtFormData.amount),
        description: debtFormData.description
      }

      await financeService.updateDebt(editingDebt.id, debtData)
      setDebtFormData({ playerName: '', amount: '', description: '' })
      setEditingDebt(null)
      setShowEditDebtModal(false)
      loadDebts()
      alert('Dívida atualizada com sucesso!')
    } catch (error) {
      console.error('Erro ao atualizar dívida:', error)
      alert('Erro ao atualizar dívida')
    }
  }

  const handleDeleteDebt = async (debtId) => {
    if (!window.confirm('Tem certeza que deseja excluir esta dívida?')) return

    try {
      await financeService.deleteDebt(debtId)
      loadDebts()
      alert('Dívida excluída com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir dívida:', error)
      alert('Erro ao excluir dívida')
    }
  }

  const openEditModal = (debt) => {
    setEditingDebt(debt)
    setDebtFormData({
      playerName: debt.playerName,
      amount: debt.amount.toString(),
      description: debt.description || ''
    })
    setShowEditDebtModal(true)
  }

  const handlePayDebt = async () => {
    if (!selectedDebt) return
    
    try {
      const amount = isTotalPayment ? selectedDebt.amount : parseFloat(payAmount)
      if (isNaN(amount) || amount <= 0) {
        alert('Informe um valor válido')
        return
      }
      
      await financeService.payDebt(selectedDebt.id, amount, isTotalPayment)
      setShowPayModal(false)
      setSelectedDebt(null)
      setPayAmount('')
      loadDebts() // Recarregar dívidas
    } catch (error) {
      console.error('Erro ao quitar dívida:', error)
      alert('Erro ao quitar dívida')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.amount || !formData.description) {
      alert("Preencha todos os campos obrigatórios")
      return
    }

    const transaction = {
      type: formData.type,
      amount: parseFloat(formData.amount),
      description: formData.description,
      category: formData.category,
      date: new Date().toISOString().split("T")[0]
    }

    let result
    if (editingTransaction) {
      // Atualizar transação existente
      result = await financeService.updateTransaction(editingTransaction.id, transaction)
    } else {
      // Criar nova transação
      result = await onAddTransaction(transaction)
    }

    if (result.success) {
      setFormData({
        type: "income",
        amount: "",
        description: "",
        category: "payment"
      })
      setShowAddForm(false)
      setEditingTransaction(null)
    }
  }

  // Lógica de filtragem e paginação
  const filteredTransactions = transactions.filter(transaction =>
    transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transaction.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const indexOfLastTransaction = currentPage * transactionsPerPage
  const indexOfFirstTransaction = indexOfLastTransaction - transactionsPerPage
  const currentTransactions = filteredTransactions.slice(indexOfFirstTransaction, indexOfLastTransaction)

  const totalPages = Math.ceil(filteredTransactions.length / transactionsPerPage)

  const paginate = (pageNumber) => setCurrentPage(pageNumber)

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction)
    setFormData({
      type: transaction.type,
      amount: transaction.amount.toString(),
      description: transaction.description,
      category: transaction.category
    })
    setShowAddForm(true)
  }

  const handleDelete = async (transactionId) => {
    if (window.confirm('Tem certeza que deseja excluir esta transação?')) {
      try {
        await financeService.deleteTransaction(transactionId)
      } catch (error) {
        console.error('Erro ao excluir transação:', error)
        alert('Erro ao excluir transação')
      }
    }
  }

  const handleCancelEdit = () => {
    setEditingTransaction(null)
    setFormData({
      type: 'income',
      amount: '',
      description: '',
      category: 'payment'
    })
    setShowAddForm(false)
  }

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
      case 'quitacao_divida':
        return 'Quitação de Dívida'
      case 'quitacao_divida_parcial':
        return 'Quitação Parcial de Dívida'
      default:
        return category
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-xl text-yellow-400 font-semibold">Carregando finanças...</div>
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
            <CardTitle className="text-2xl text-center bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
              💰 Controle Financeiro
            </CardTitle>
            <p className="text-center text-muted-foreground">
              Gerencie entradas e saídas do grupo
            </p>
          </CardHeader>
        </Card>

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Saldo Atual */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-6 text-center">
              <div className={`text-3xl font-bold mb-2 ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {formatCurrency(balance)}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                <PiggyBank className="w-4 h-4" />
                Saldo Atual
              </div>
            </CardContent>
          </Card>

          {/* Total de Entradas do Mês */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">
                {formatCurrency(
                  transactions
                    .filter(t => {
                      const transactionDate = new Date(t.createdAt?.seconds ? t.createdAt.seconds * 1000 : t.createdAt)
                      const currentMonth = new Date().getMonth()
                      const currentYear = new Date().getFullYear()
                      return t.type === 'income' && 
                             transactionDate.getMonth() === currentMonth && 
                             transactionDate.getFullYear() === currentYear
                    })
                    .reduce((sum, t) => sum + t.amount, 0)
                )}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Receita do Mês
              </div>
            </CardContent>
          </Card>

          {/* Total de Saídas do Mês */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-red-400 mb-2">
                {formatCurrency(
                  transactions
                    .filter(t => {
                      const transactionDate = new Date(t.createdAt?.seconds ? t.createdAt.seconds * 1000 : t.createdAt)
                      const currentMonth = new Date().getMonth()
                      const currentYear = new Date().getFullYear()
                      return t.type === 'expense' && 
                             transactionDate.getMonth() === currentMonth && 
                             transactionDate.getFullYear() === currentYear
                    })
                    .reduce((sum, t) => sum + t.amount, 0)
                )}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                <TrendingDown className="w-4 h-4" />
                Despesa do Mês
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center flex-wrap">
          <Button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Transação
          </Button>
          
          <Button
            onClick={() => setShowDebtManagement(!showDebtManagement)}
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700"
          >
            <AlertCircle className="w-4 h-4 mr-2" />
            Gerenciar Dívidas ({debts.length})
          </Button>

          {matchSettings?.rentPrice && (
            <Button
              onClick={async () => {
                const transaction = {
                  type: 'expense',
                  amount: parseFloat(matchSettings.rentPrice),
                  description: `PAGAMENTO ALUGUEL QUADRA - ${matchSettings.courtName || 'QUADRA'}`, 
                  category: 'field_rent',
                  date: new Date().toISOString().split('T')[0]
                }
                
                const result = await onAddTransaction(transaction)
                if (result.success) {
                  alert('Pagamento da quadra registrado com sucesso!')
                }
              }}
              className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
            >
              <Receipt className="w-4 h-4 mr-2" />
              Pagar a Quadra
            </Button>
          )}
        </div>

        {/* Gerenciamento de Dívidas */}
        {showDebtManagement && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50 mt-6">
            <CardHeader>
              <CardTitle className="text-lg text-amber-400 flex items-center justify-between">
                <span>Dívidas de Jogadores</span>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    onClick={() => setShowCreateDebtModal(true)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Lançar Dívida
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowDebtManagement(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {debts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhuma dívida pendente encontrada
                </div>
              ) : (
                <div className="space-y-3">
                  {debts.map((debt) => (
                    <div key={debt.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-semibold text-foreground">{debt.playerName}</div>
                        <div className="text-sm text-muted-foreground">
                          {debt.description || 'Dívida de Jogo'} - {formatDate(debt.createdAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-4">
                        <div className="text-right">
                          <div className="text-lg font-bold text-amber-400">{formatCurrency(debt.amount)}</div>
                          {debt.paidAmount > 0 && (
                            <div className="text-xs text-muted-foreground">Pago: {formatCurrency(debt.paidAmount)}</div>
                          )}
                        </div>
                        <Button 
                          size="sm" 
                          onClick={() => {
                            setSelectedDebt(debt)
                            setShowPayModal(true)
                          }}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          Quitar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => openEditModal(debt)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleDeleteDebt(debt.id)}
                          className="text-red-500 hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Formulário de Nova Transação */}
        {showAddForm && (
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-lg text-yellow-400">
                {editingTransaction ? 'Editar Transação' : 'Adicionar Transação'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Tipo</Label>
                    <Select 
                      value={formData.type} 
                      onValueChange={(value) => setFormData({...formData, type: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="income">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-green-400" />
                            Entrada
                          </div>
                        </SelectItem>
                        <SelectItem value="expense">
                          <div className="flex items-center gap-2">
                            <TrendingDown className="w-4 h-4 text-red-400" />
                            Saída
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Categoria</Label>
                    <Select 
                      value={formData.category} 
                      onValueChange={(value) => setFormData({...formData, category: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="payment">Pagamento de Jogador</SelectItem>
                        <SelectItem value="field_rent">Aluguel do Campo</SelectItem>
                        <SelectItem value="equipment">Equipamentos</SelectItem>
                        <SelectItem value="other">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Valor</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    placeholder="0,00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value.toUpperCase()})}
                    placeholder="DESCREVA A TRANSAÇÃO..."
                    required
                    style={{ textTransform: 'uppercase' }}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1">
                    {editingTransaction ? 'Atualizar' : 'Adicionar'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={editingTransaction ? handleCancelEdit : () => setShowAddForm(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Barra de Pesquisa */}
        <div className="mb-4">
          <Input
            type="text"
            placeholder="Pesquisar transações..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-input border-border text-foreground"
          />
        </div>

        {/* Lista de Transações */}
        <Card className="bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-lg text-yellow-400">Histórico de Transações</CardTitle>
          </CardHeader>
          <CardContent>
            {currentTransactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma transação encontrada
              </div>
            ) : (
              <div className="space-y-3">
                {currentTransactions.map((transaction) => (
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

                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="text-right">
                        <div className={`text-sm sm:text-lg font-bold ${
                          transaction.type === 'income' ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {transaction.type === 'income' ? 'Entrada' : 'Saída'}
                        </Badge>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(transaction)}
                          className="h-8 w-8 p-0 sm:h-8 sm:w-8"
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(transaction.id)}
                          className="h-8 w-8 p-0 sm:h-8 sm:w-8 text-red-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Controles de Paginação */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {[...Array(totalPages).keys()].map(number => (
                  <Button
                    key={number + 1}
                    onClick={() => paginate(number + 1)}
                    className={`${
                      currentPage === number + 1 
                        ? 'bg-yellow-500 text-black' 
                        : 'bg-muted/50 text-foreground hover:bg-muted/70'
                    }`}
                  >
                    {number + 1}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal de Quitação de Dívida */}
      <Dialog open={showPayModal} onOpenChange={setShowPayModal}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-yellow-400">Quitar Dívida - {selectedDebt?.playerName}</DialogTitle>
            <DialogDescription>
              Dívida total de {formatCurrency(selectedDebt?.amount || 0)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-4">
              <Button 
                variant={isTotalPayment ? 'default' : 'outline'}
                onClick={() => setIsTotalPayment(true)}
                className="flex-1"
              >
                Total
              </Button>
              <Button 
                variant={!isTotalPayment ? 'default' : 'outline'}
                onClick={() => setIsTotalPayment(false)}
                className="flex-1"
              >
                Parcial
              </Button>
            </div>
            {!isTotalPayment && (
              <div className="space-y-2">
                <Label>Valor do Abatimento (R$)</Label>
                <Input 
                  type="number" 
                  step="0.01" 
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="0,00"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPayModal(false)}>Cancelar</Button>
            <Button onClick={handlePayDebt} className="bg-green-600 hover:bg-green-700">Confirmar Pagamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Criação de Dívida */}
      <Dialog open={showCreateDebtModal} onOpenChange={setShowCreateDebtModal}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-yellow-400">Lançar Dívida Manual</DialogTitle>
            <DialogDescription>
              Crie uma nova dívida para um jogador
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="playerName">Nome do Jogador</Label>
              <Input 
                id="playerName"
                value={debtFormData.playerName}
                onChange={(e) => setDebtFormData({...debtFormData, playerName: e.target.value})}
                placeholder="Digite o nome do jogador"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Valor da Dívida (R$)</Label>
              <Input 
                id="amount"
                type="number" 
                step="0.01" 
                value={debtFormData.amount}
                onChange={(e) => setDebtFormData({...debtFormData, amount: e.target.value})}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição (Opcional)</Label>
              <Textarea 
                id="description"
                value={debtFormData.description}
                onChange={(e) => setDebtFormData({...debtFormData, description: e.target.value})}
                placeholder="Motivo da dívida..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDebtModal(false)}>Cancelar</Button>
            <Button onClick={handleCreateDebt} className="bg-green-600 hover:bg-green-700">Criar Dívida</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição de Dívida */}
      <Dialog open={showEditDebtModal} onOpenChange={setShowEditDebtModal}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-yellow-400">Editar Dívida</DialogTitle>
            <DialogDescription>
              Atualize as informações da dívida
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editPlayerName">Nome do Jogador</Label>
              <Input 
                id="editPlayerName"
                value={debtFormData.playerName}
                onChange={(e) => setDebtFormData({...debtFormData, playerName: e.target.value})}
                placeholder="Digite o nome do jogador"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editAmount">Valor da Dívida (R$)</Label>
              <Input 
                id="editAmount"
                type="number" 
                step="0.01" 
                value={debtFormData.amount}
                onChange={(e) => setDebtFormData({...debtFormData, amount: e.target.value})}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editDescription">Descrição (Opcional)</Label>
              <Textarea 
                id="editDescription"
                value={debtFormData.description}
                onChange={(e) => setDebtFormData({...debtFormData, description: e.target.value})}
                placeholder="Motivo da dívida..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDebtModal(false)}>Cancelar</Button>
            <Button onClick={handleEditDebt} className="bg-yellow-600 hover:bg-yellow-700">Atualizar Dívida</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default FinanceControl
