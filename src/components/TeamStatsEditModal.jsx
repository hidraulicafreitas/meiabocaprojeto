import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { teamStatsService } from '../lib/firestoreService'

export default function TeamStatsEditModal({ isOpen, onClose, teamName, currentStats, onSave }) {
  const [stats, setStats] = useState(currentStats)

  useEffect(() => {
    setStats(currentStats)
  }, [currentStats])

  const handleChange = (e) => {
    const { name, value } = e.target
    setStats(prev => ({
      ...prev,
      [name]: parseInt(value) || 0
    }))
  }

  const handleSave = async () => {
    try {
      const changes = {
        goalsFor: (stats.goalsFor || 0) - (currentStats.goalsFor || 0),
        goalsAgainst: (stats.goalsAgainst || 0) - (currentStats.goalsAgainst || 0),
        wins: (stats.wins || 0) - (currentStats.wins || 0),
        losses: (stats.losses || 0) - (currentStats.losses || 0),
        draws: (stats.draws || 0) - (currentStats.draws || 0),
      };
      await teamStatsService.updateTeamStats(teamName, changes);
      onSave();
      onClose();
    } catch (error) {
      console.error("Erro ao salvar estatísticas do time manualmente:", error);
      alert("Erro ao salvar estatísticas. Tente novamente.");
    }
  };

  if (!currentStats) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-card border-border p-6">
        <DialogHeader>
          <DialogTitle className="text-foreground">Editar Estatísticas do Time {teamName.toUpperCase()}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <div>
            <Label htmlFor="goalsFor" className="text-muted-foreground">Gols Pró</Label>
            <Input id="goalsFor" name="goalsFor" type="number" value={stats.goalsFor || 0} onChange={handleChange} className="bg-input border-border text-foreground" />
          </div>
          <div>
            <Label htmlFor="goalsAgainst" className="text-muted-foreground">Gols Contra</Label>
            <Input id="goalsAgainst" name="goalsAgainst" type="number" value={stats.goalsAgainst || 0} onChange={handleChange} className="bg-input border-border text-foreground" />
          </div>
          <div>
            <Label htmlFor="wins" className="text-muted-foreground">Vitórias</Label>
            <Input id="wins" name="wins" type="number" value={stats.wins || 0} onChange={handleChange} className="bg-input border-border text-foreground" />
          </div>
          <div>
            <Label htmlFor="losses" className="text-muted-foreground">Derrotas</Label>
            <Input id="losses" name="losses" type="number" value={stats.losses || 0} onChange={handleChange} className="bg-input border-border text-foreground" />
          </div>
          <div>
            <Label htmlFor="draws" className="text-muted-foreground">Empates</Label>
            <Input id="draws" name="draws" type="number" value={stats.draws || 0} onChange={handleChange} className="bg-input border-border text-foreground" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="border-border text-foreground">Cancelar</Button>
          <Button onClick={handleSave} className="bg-yellow-600 hover:bg-yellow-700 text-black">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


