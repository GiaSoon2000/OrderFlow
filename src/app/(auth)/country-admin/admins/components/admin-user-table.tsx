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
import { MoreHorizontal, PlusCircle, User as UserIcon, Trash2, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { User, Restaurant } from "@/lib/types";
import { useAuth } from "@/components/auth/auth-provider";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/firebase";
import { addDoc, updateDoc, deleteDoc, doc, collection } from "firebase/firestore";
import { forceResetUI } from "@/lib/utils";

export function AdminUserTable({ initialAdmins, restaurants, onAdminChange }: { initialAdmins: User[], restaurants: Restaurant[], onAdminChange: () => void }) {
  const { user: countryAdmin } = useAuth();
  const [admins, setAdmins] = React.useState<User[]>(initialAdmins);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const { toast } = useToast();

  React.useEffect(() => {
    setAdmins(initialAdmins);
  }, [initialAdmins]);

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
  
  const handleDelete = async (userToDelete: User) => {
    try {
        await deleteDoc(doc(db, "users", userToDelete.id));
        toast({ title: "Admin Deleted", description: `Successfully removed ${userToDelete.email}.` });
        onAdminChange();
        forceResetUI();
    } catch(e) { 
        console.error("Error deleting user:", e); 
        toast({ variant: 'destructive', title: 'Error', description: 'Could not delete admin.' });
    }
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!countryAdmin?.countryId || isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const restaurantId = formData.get("restaurantId") as string;

    if (!email || !restaurantId) {
        toast({ variant: 'destructive', title: 'Error', description: 'All fields are required.' });
        setIsSubmitting(false);
        return;
    }

    try {
        if (currentUser) {
            // Edit
            const userRef = doc(db, "users", currentUser.id);
            await updateDoc(userRef, { email, restaurantId });
            toast({ title: "Admin Updated", description: `Successfully updated ${email}.` });
        } else {
            // Create a new user doc
            await addDoc(collection(db, "users"), {
                email,
                restaurantId,
                role: 'RestaurantAdmin',
                countryId: countryAdmin.countryId
            });
            toast({ title: "Admin Created", description: `Successfully created ${email}.` });
        }
        onAdminChange();
        setIsFormOpen(false);
        // Buffered data reset to ensure UI integrity
        setTimeout(() => {
            setCurrentUser(null);
            forceResetUI();
        }, 400);
    } catch(e) { 
        console.error("Error saving admin:", e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not save admin details.' });
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleFormOpenChange = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
        setTimeout(() => {
            setCurrentUser(null);
            forceResetUI();
        }, 400);
    }
  }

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
            {admins.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  No restaurant admins found.
                </TableCell>
              </TableRow>
            )}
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

      <Dialog open={isFormOpen} onOpenChange={handleFormOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{currentUser ? "Edit Admin" : "Create Admin"}</DialogTitle>
            <DialogDescription>
              {currentUser ? "Update the admin's details." : "Add a new restaurant admin."}
            </DialogDescription>
          </DialogHeader>
          <form id="admin-user-form" onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" defaultValue={currentUser?.email} required />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="restaurantId">Restaurant</Label>
                    <Select name="restaurantId" defaultValue={currentUser?.restaurantId}>
                        <SelectTrigger id="restaurantId">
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
              <Button type="button" variant="outline" onClick={() => handleFormOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
