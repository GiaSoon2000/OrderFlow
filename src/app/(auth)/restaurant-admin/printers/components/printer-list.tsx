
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { MoreHorizontal, PlusCircle, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { Printer } from "@/lib/types";
import { useAuth } from "@/components/auth/auth-provider";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { forceResetUI } from "@/lib/utils";

export function PrinterList() {
  const { user } = useAuth();
  const [printers, setPrinters] = React.useState<Printer[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [currentPrinter, setCurrentPrinter] = React.useState<Printer | null>(null);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();
  const restaurantId = user?.restaurantId;

  const fetchData = React.useCallback(async () => {
    if (!restaurantId) return;
    setLoading(true);
    try {
        const q = query(collection(db, 'printers'), where('restaurantId', '==', restaurantId));
        const querySnapshot = await getDocs(q);
        const items = querySnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as Printer[];
        setPrinters(items);
    } catch (e) {
        console.error("Failed to load printers from Firestore", e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load printers.' });
    } finally {
        setLoading(false);
    }
  }, [restaurantId, toast]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleEdit = (printer: Printer) => {
    setCurrentPrinter(printer);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setCurrentPrinter(null);
    setIsFormOpen(true);
  };
  
  const handleDelete = (printer: Printer) => {
    setCurrentPrinter(printer);
    setIsAlertOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!restaurantId || isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const ipAddress = formData.get("ipAddress") as string;
    const station = formData.get("station") as "kitchen" | "bar" | "cashier";
    const status = formData.get("status") === 'on' ? 'online' : 'offline';
    
    const newDoc = {
      name,
      ipAddress,
      station,
      status,
      restaurantId,
    };

    try {
      if (currentPrinter) {
        await updateDoc(doc(db, 'printers', currentPrinter.id), newDoc);
        toast({ title: "Printer Updated", description: `Successfully updated ${name}.` });
      } else {
        await addDoc(collection(db, 'printers'), newDoc);
        toast({ title: "Printer Created", description: `Successfully created ${name}.` });
      }
      fetchData();
      setIsFormOpen(false);
      // Buffered data reset to ensure UI integrity during closing phase
      setTimeout(() => {
          setCurrentPrinter(null);
          forceResetUI();
      }, 400);
    } catch (error) {
      console.error("Error saving printer:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not save printer.' });
    } finally {
        setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (currentPrinter) {
        try {
            await deleteDoc(doc(db, 'printers', currentPrinter.id));
            toast({ title: "Printer Deleted", description: `Successfully deleted ${currentPrinter.name}.` });
            fetchData();
        } catch (error) {
            console.error("Error deleting printer:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not delete printer.' });
        }
    }
    setIsAlertOpen(false);
    setTimeout(() => {
        setCurrentPrinter(null);
        forceResetUI();
    }, 400);
  };

  const handleFormOpenChange = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
        setTimeout(() => {
            setCurrentPrinter(null);
            forceResetUI();
        }, 400);
    }
  };

  const handleAlertOpenChange = (open: boolean) => {
    setIsAlertOpen(open);
    if (!open) {
        setTimeout(() => {
            setCurrentPrinter(null);
            forceResetUI();
        }, 400);
    }
  };

  if (loading) {
    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Skeleton className="h-10 w-32" />
            </div>
            <div className="rounded-lg border">
                <Skeleton className="h-48 w-full" />
            </div>
        </div>
    )
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleCreate}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Printer
        </Button>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Printer Name</TableHead>
              <TableHead>Station</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {printers.length === 0 && (
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">No printers configured.</TableCell>
                </TableRow>
            )}
            {printers.map((printer) => (
              <TableRow key={printer.id}>
                <TableCell className="font-medium">{printer.name}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{printer.station}</Badge></TableCell>
                <TableCell>{printer.ipAddress}</TableCell>
                <TableCell>
                  <Badge variant={printer.status === "online" ? "default" : "secondary"}>
                    {printer.status}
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
                      <DropdownMenuItem onClick={() => handleEdit(printer)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(printer)} className="text-destructive">Delete</DropdownMenuItem>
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
            <DialogTitle>{currentPrinter ? "Edit Printer" : "Create Printer"}</DialogTitle>
            <DialogDescription>
              {currentPrinter ? "Update the printer details." : "Add a new printer to a station."}
            </DialogDescription>
          </DialogHeader>
          <form id="printer-form" onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" defaultValue={currentPrinter?.name} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ipAddress">IP Address</Label>
                <Input id="ipAddress" name="ipAddress" defaultValue={currentPrinter?.ipAddress} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="station">Station</Label>
                <Select name="station" defaultValue={currentPrinter?.station}>
                    <SelectTrigger id="station">
                        <SelectValue placeholder="Select a station" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="kitchen">Kitchen</SelectItem>
                        <SelectItem value="bar">Bar</SelectItem>
                        <SelectItem value="cashier">Cashier</SelectItem>
                    </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-4">
                <Label htmlFor="status" >Status is Online</Label>
                <Switch id="status" name="status" defaultChecked={currentPrinter?.status === 'online'} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleFormOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isAlertOpen} onOpenChange={handleAlertOpenChange}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the printer configuration.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
