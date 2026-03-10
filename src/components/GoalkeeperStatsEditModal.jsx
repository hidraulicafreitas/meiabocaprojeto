
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { goalkeeperStatsService } from '../lib/firestoreService';

export default function GoalkeeperStatsEditModal({ isOpen, onClose, goalkeepers, onSave }) {
  const [selectedGoalkeeperId, setSelectedGoalkeeperId] = useState('');
  const [penaltiesDefended, setPenaltiesDefended] = useState(0);
  const [penaltiesSuffered, setPenaltiesSuffered] = useState(0);

  useEffect(() => {
    if (isOpen && goalkeepers && goalkeepers.length > 0) {
      if (!selectedGoalkeeperId) {
        // If no goalkeeper is selected, default to the first one
        const firstGoalkeeper = goalkeepers[0];
        setSelectedGoalkeeperId(firstGoalkeeper.id);
        setPenaltiesDefended(firstGoalkeeper.penaltiesDefended || 0);
        setPenaltiesSuffered(firstGoalkeeper.penaltiesSuffered || 0);
      }
    }
  }, [isOpen, goalkeepers]);

  const handleGoalkeeperChange = (goalkeeperId) => {
    setSelectedGoalkeeperId(goalkeeperId);
    const selectedGoalkeeper = goalkeepers.find(gk => gk.id === goalkeeperId);
    if (selectedGoalkeeper) {
      setPenaltiesDefended(selectedGoalkeeper.penaltiesDefended || 0);
      setPenaltiesSuffered(selectedGoalkeeper.penaltiesSuffered || 0);
    }
  };

  const handleSave = async () => {
    if (!selectedGoalkeeperId) {
      alert("Por favor, selecione um goleiro.");
      return;
    }

    try {
      const currentGoalkeeper = goalkeepers.find(gk => gk.id === selectedGoalkeeperId);
      const oldPenaltiesDefended = currentGoalkeeper?.penaltiesDefended || 0;
      const oldPenaltiesSuffered = currentGoalkeeper?.penaltiesSuffered || 0;

      const incrementDefended = parseInt(penaltiesDefended || 0) - oldPenaltiesDefended;
      const incrementSuffered = parseInt(penaltiesSuffered || 0) - oldPenaltiesSuffered;

      await goalkeeperStatsService.updateGoalkeeperStats(selectedGoalkeeperId, {
        penaltiesDefended: incrementDefended,
        penaltiesSuffered: incrementSuffered,
      });
      onSave();
      handleClose();
    } catch (error) {
      console.error("Erro ao salvar estatísticas do goleiro:", error);
      alert("Erro ao salvar estatísticas do goleiro. Verifique o console para mais detalhes.");
    }
  };

  const handleClose = () => {
    setSelectedGoalkeeperId('');
    setPenaltiesDefended(0);
    setPenaltiesSuffered(0);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px] bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-yellow-400">Editar Estatísticas do Goleiro</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="goalkeeper" className="text-right text-muted-foreground">
              Goleiro
            </Label>
            <Select value={selectedGoalkeeperId} onValueChange={handleGoalkeeperChange}>
              <SelectTrigger className="col-span-3 bg-input border-border text-foreground">
                <SelectValue placeholder="Selecione um goleiro" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {goalkeepers?.map((goalkeeper) => (
                  <SelectItem key={goalkeeper.id} value={goalkeeper.id} className="text-foreground hover:bg-accent">
                    {goalkeeper.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="penaltiesDefended" className="text-right text-muted-foreground">
              Pênaltis Defendidos
            </Label>
            <Input
              id="penaltiesDefended"
              type="number"
              value={penaltiesDefended}
              onChange={(e) => setPenaltiesDefended(e.target.value)}
              className="col-span-3 bg-input border-border text-foreground"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="penaltiesSuffered" className="text-right text-muted-foreground">
              Pênaltis Sofridos
            </Label>
            <Input
              id="penaltiesSuffered"
              type="number"
              value={penaltiesSuffered}
              onChange={(e) => setPenaltiesSuffered(e.target.value)}
              className="col-span-3 bg-input border-border text-foreground"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} className="border-border text-foreground hover:bg-accent">
            Cancelar
          </Button>
          <Button onClick={handleSave} className="bg-yellow-600 hover:bg-yellow-700 text-black">
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


