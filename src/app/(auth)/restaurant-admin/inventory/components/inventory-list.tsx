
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
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, PackagePlus, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth/auth-provider";
import type { InventoryItem } from "@/lib/types";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";

type Unit = 'kg' | 'liters' | 'units';

export function InventoryList() {
  const { user } = useAuth();
  const [inventory, setInventory] = React.useState<InventoryItem[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isStockOpen, setIsStockOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [currentItem, setCurrentItem] = React.useState<InventoryItem | null>(null);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();

  const fetchData = React.useCallback(async () => {
    if (!user?.restaurantId) return;
    setLoading(true);
    try {
        const q = query(collection(db, 'inventoryItems'), where('restaurantId', '==', user.restaurantId));
        const querySnapshot = await getDocs(q);
        const items = querySnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as InventoryItem[];
        setInventory(items.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (e) {
        console.error("Failed to load inventory from Firestore", e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load inventory.' });
    } finally {
        setLoading(false);
    }
  }, [user?.restaurantId, toast]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleEdit = (item: InventoryItem) => {
    setCurrentItem(item);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setCurrentItem(null);
    setIsFormOpen(true);
  };
  
  const handleAddStock = (item: InventoryItem) => {
    setCurrentItem(item);
    setIsStockOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user?.restaurantId || isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const stock = parseInt(formData.get("stock") as string, 10);
    const unit = formData.get("unit") as Unit;
    const reorderLevel = parseInt(formData.get("reorderLevel") as string, 10);
    const supplier = formData.get("supplier") as string;

    const newDoc = {
        name,
        stock,
        unit,
        reorderLevel,
        supplier,
        restaurantId: user.restaurantId,
    };

    try {
        if (currentItem) { // Editing
            await updateDoc(doc(db, 'inventoryItems', currentItem.id), newDoc);
            toast({ title: "Item Updated", description: `Successfully updated ${name}.` });
        } else { // Creating
            await addDoc(collection(db, 'inventoryItems'), newDoc);
            toast({ title: "Item Created", description: `Successfully created ${name}.` });
        }
        fetchData();
        setIsFormOpen(false);
        setCurrentItem(null);
    } catch (error) {
        console.error("Error saving inventory item:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not save item.' });
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleStockSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentItem || isSubmitting) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const additionalStock = parseInt(formData.get("additionalStock") as string, 10);
    
    if (isNaN(additionalStock)) {
        toast({ variant: 'destructive', title: 'Invalid amount' });
        setIsSubmitting(false);
        return;
    }

    const wasBelowReorder = currentItem.stock <= currentItem.reorderLevel;
    const newStock = currentItem.stock + additionalStock;

    try {
        await updateDoc(doc(db, 'inventoryItems', currentItem.id), { stock: newStock });
        fetchData();
        toast({ title: "Stock Updated", description: `${additionalStock} ${currentItem.unit} added to ${currentItem.name}.` });
        
        if (wasBelowReorder && newStock > currentItem.reorderLevel) {
            toast({
                title: "Stock Level Restored!",
                description: `Stock for ${currentItem.name} is now above reorder level.`,
                variant: "default"
            });
        }
        setIsStockOpen(false);
        setCurrentItem(null);
    } catch (error) {
        console.error("Error updating stock:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not update stock.' });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleDelete = async (item: InventoryItem) => {
    try {
        await deleteDoc(doc(db, 'inventoryItems', item.id));
        toast({ title: "Item Deleted", description: `${item.name} has been removed from inventory.` });
        fetchData();
    } catch (error) {
        console.error("Error deleting item:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not delete item.' });
    }
  };

  const getStatus = (item: InventoryItem) => {
    if (item.stock <= 0) return { text: "Out of Stock", variant: "destructive" as const };
    if (item.stock <= item.reorderLevel) return { text: "Low Stock", variant: "secondary" as const };
    return { text: "In Stock", variant: "default" as const };
  }

  if (loading) {
    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Skeleton className="h-10 w-36" />
            </div>
            <div className="rounded-lg border">
                <Skeleton className="h-64 w-full" />
            </div>
        </div>
    )
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleCreate}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Item
        </Button>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item Name</TableHead>
              <TableHead>Current Stock</TableHead>
              <TableHead>Reorder Level</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inventory.length === 0 && (
                <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">No inventory items found.</TableCell>
                </TableRow>
            )}
            {inventory.map((item) => {
                const status = getStatus(item);
                return (
                    <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.stock} {item.unit}</TableCell>
                        <TableCell>{item.reorderLevel} {item.unit}</TableCell>
                        <TableCell>{item.supplier}</TableCell>
                        <TableCell>
                        <Badge variant={status.variant}>
                            {status.text}
                        </Badge>
                        </TableCell>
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
                            <DropdownMenuItem onClick={() => handleAddStock(item)}><PackagePlus className="mr-2 h-4 w-4"/>Add Stock</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(item)}><Pencil className="mr-2 h-4 w-4"/>Edit Item</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(item)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4"/>Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        </TableCell>
                    </TableRow>
                )
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{currentItem ? "Edit Inventory Item" : "Create Inventory Item"}</DialogTitle>
            <DialogDescription>
              {currentItem ? "Update the item details." : "Add a new item to your inventory."}
            </DialogDescription>
          </DialogHeader>
          <form id="inventory-item-form" onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">Name</Label>
                    <Input id="name" name="name" defaultValue={currentItem?.name} className="col-span-3" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="stock" className="text-right">Stock</Label>
                    <Input id="stock" name="stock" type="number" defaultValue={currentItem?.stock} className="col-span-3" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="unit" className="text-right">Unit</Label>
                    <Select name="unit" defaultValue={currentItem?.unit || 'units'}>
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder="Select a unit" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="units">Units</SelectItem>
                            <SelectItem value="kg">Kilograms (kg)</SelectItem>
                            <SelectItem value="liters">Liters (L)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="reorderLevel" className="text-right">Reorder At</Label>
                    <Input id="reorderLevel" name="reorderLevel" type="number" defaultValue={currentItem?.reorderLevel} className="col-span-3" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="supplier" className="text-right">Supplier</Label>
                    <Input id="supplier" name="supplier" defaultValue={currentItem?.supplier} className="col-span-3" />
                </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isStockOpen} onOpenChange={setIsStockOpen}>
        <DialogContent className="sm:max-w-sm">
            <DialogHeader>
                <DialogTitle>Add Stock for {currentItem?.name}</DialogTitle>
                <DialogDescription>
                    Enter the amount of stock you are adding. Current stock is {currentItem?.stock} {currentItem?.unit}.
                </DialogDescription>
            </DialogHeader>
            <form id="add-stock-form" onSubmit={handleStockSubmit}>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="additionalStock" className="text-right">Add</Label>
                        <Input id="additionalStock" name="additionalStock" type="number" placeholder="0" className="col-span-3" required />
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsStockOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Add Stock
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
