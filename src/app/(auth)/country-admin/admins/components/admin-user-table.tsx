
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button";
import { MoreHorizontal, PlusCircle, User as UserIcon, Trash2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { User, Restaurant } from "@/lib/types";
import { useAuth } from "@/components/auth/auth-provider";
import { Badge } from "@/components/ui/badge";

export function AdminUserTable({ initialAdmins, restaurants }: { initialAdmins: User[], restaurants: Restaurant[] }) {
  const { user: countryAdmin } = useAuth();
  const [admins, setAdmins] = React.useState<User[]>(initialAdmins);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const { toast } = useToast();

  React.useEffect(() => {
    setAdmins(initialAdmins);
  }, [initialAdmins]);

  const updateGlobalUsers = (updatedUserList: User[]) => {
    localStorage.setItem('users', JSON.stringify(updatedUserList));
  };

  const getRestaurantName = (restaurantId?: string) => {
    return restaurants.find(r => r.id === restaurantId)?.name || 'N/A';
  }

  const handleEdit = (user: User) => {
    setCurrentUser(user);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setCurrentUser(null);
    setIsFormOpen(true);
  };
  
  const handleDelete = (user: User) => {
    setAdmins(admins.filter(a => a.id !== user.id));
    
    try {
        const allUsers: User[] = JSON.parse(localStorage.getItem('users') || '[]');
        updateGlobalUsers(allUsers.filter(u => u.id !== user.id));
    } catch(e) { console.error(e); }

    toast({ title: "Admin Deleted", description: `Successfully removed ${user.email}.` });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!countryAdmin?.countryId) return;

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const restaurantId = formData.get("restaurantId") as string;

    if (currentUser) {
      // Edit
      setAdmins(admins.map(u => u.id === currentUser.id ? { ...u, email, restaurantId } : u));
      
      try {
        const allUsers: User[] = JSON.parse(localStorage.getItem('users') || '[]');
        const updatedAllUsers = allUsers.map(u => u.id === currentUser.id ? { ...u, email, restaurantId, role: 'RestaurantAdmin', countryId: countryAdmin.countryId } : u);
        updateGlobalUsers(updatedAllUsers);
      } catch(e) { console.error(e); }

      toast({ title: "Admin Updated", description: `Successfully updated ${email}.` });
    } else {
      // Create
      const newUser: User = { 
        id: `user-${Date.now()}`,
        email,
        role: 'RestaurantAdmin',
        restaurantId,
        countryId: countryAdmin.countryId
      };
      setAdmins([...admins, newUser]);

      try {
        const allUsers: User[] = JSON.parse(localStorage.getItem('users') || '[]');
        updateGlobalUsers([...allUsers, newUser]);
      } catch(e) { console.error(e); }

      toast({ title: "Admin Created", description: `Successfully created ${email}.` });
    }
    setIsFormOpen(false);
    setCurrentUser(null);
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleCreate}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Admin
        </Button>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Assigned Restaurant</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {admins.map((admin) => (
              <TableRow key={admin.id}>
                <TableCell className="font-medium flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                    {admin.email}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">Restaurant Admin</Badge>
                </TableCell>
                <TableCell>{getRestaurantName(admin.restaurantId)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button aria-haspopup="true" size="icon" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => handleEdit(admin)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(admin)} className="text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{currentUser ? "Edit Admin" : "Create Admin"}</DialogTitle>
            <DialogDescription>
              {currentUser ? "Update the admin's details." : "Add a new restaurant admin."}
            </DialogDescription>
          </DialogHeader>
          <form id="admin-user-form" onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">Email</Label>
                    <Input id="email" name="email" type="email" defaultValue={currentUser?.email} className="col-span-3" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="restaurantId" className="text-right">Restaurant</Label>
                    <Select name="restaurantId" defaultValue={currentUser?.restaurantId}>
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder="Select a restaurant" />
                        </SelectTrigger>
                        <SelectContent>
                            {restaurants.map(r => (
                                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
