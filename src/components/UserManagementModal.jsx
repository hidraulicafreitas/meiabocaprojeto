import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from "@/components/ui/use-toast"


const UserManagementModal = ({ isOpen, onClose, matchListService, userService, mainList, waitingList }) => {
  const [allUsers, setAllUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [action, setAction] = useState("add"); // Ação padrão é 'add'
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && userService) { // Adicionado verificação para userService
      userService.getAllUsers().then(users => {
        const nonGuestUsers = users.filter(u => !u.isGuest);
        setAllUsers(nonGuestUsers);
        setFilteredUsers(nonGuestUsers);
      }).catch(error => {
        console.error("Erro ao buscar usuários:", error);
        toast({
          title: "Erro",
          description: "Não foi possível carregar a lista de usuários.",
          variant: "destructive",
        });
      });
    }
  }, [isOpen, userService]); // Adicionado userService como dependência

  useEffect(() => {
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    const filtered = allUsers.filter(user => 
      user.name.toLowerCase().includes(lowerCaseSearchTerm) || 
      user.username.toLowerCase().includes(lowerCaseSearchTerm)
    );
    setFilteredUsers(filtered);
  }, [searchTerm, allUsers]);

  const handleAddPlayer = async (userToAdd) => {
    try {
      const playerData = {
        id: userToAdd.id,
        name: userToAdd.name,
        username: userToAdd.username,
        position: userToAdd.position,
        isPaid: userToAdd.position === 'Goleiro',
        isAdmin: userToAdd.isAdmin || false,
        joinedAt: Date.now(),
        profileImageUrl: userToAdd.profileImageUrl || null,
        isMember: userToAdd.isMember || false, // Adicionar isMember aqui
      };
      await matchListService.addPlayerToList(userToAdd.id, playerData);
      toast({
        title: "Sucesso",
        description: `${userToAdd.name} foi adicionado à lista.`,
      });
      // Opcional: fechar o modal ou limpar a pesquisa após adicionar
      setSearchTerm("");
      setFilteredUsers([]);
    } catch (error) {
      console.error(`Erro ao adicionar jogador:`, error);
      toast({
        title: "Erro",
        description: `Ocorreu um erro ao tentar adicionar ${userToAdd.name}. `,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Gerenciar Jogadores</DialogTitle>

        </DialogHeader>
        <div className="space-y-4">

            <div>
                <label>Pesquisar Jogador</label>
                <Input 
                  type="text" 
                  placeholder="Pesquisar por nome ou username..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="max-h-60 overflow-y-auto">
                {searchTerm && filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                        <div 
                            key={user.id} 
                            className="flex items-center justify-between p-2 hover:bg-gray-100 cursor-pointer"
                            onClick={() => handleAddPlayer(user)}
                        >
                            <span>{user.name} ({user.username})</span>
	                            <Button size="sm">Adicionar</Button>
	                        </div>
                    ))
                ) : (
                    searchTerm && <p className="text-center text-muted-foreground">Nenhum jogador encontrado.</p>
                )}
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserManagementModal;


