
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
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { Printer } from "@/lib/types";
import { printers as initialPrinters } from "@/lib/data";
import { useAuth } from "@/components/auth/auth-provider";

export function PrinterList() {
  const { user } = useAuth();
  const [printers, setPrinters] = React.useState<Printer[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [currentPrinter, setCurrentPrinter] = React.useState<Printer | null>(null);
  const { toast } = useToast();
  const restaurantId = user?.restaurantId;

  React.useEffect(() => {
    if (restaurantId) {
        try {
            const storageKey = `printers_${restaurantId}`;
            const storedPrinters: Printer[] = JSON.parse(localStorage.getItem(storageKey) || '[]');
            if (storedPrinters.length > 0) {
                setPrinters(storedPrinters);
            } else {
                const restaurantPrinters = initialPrinters.filter(p => p.restaurantId === restaurantId);
                setPrinters(restaurantPrinters);
                localStorage.setItem(storageKey, JSON.stringify(restaurantPrinters));
            }
        } catch (e) {
            console.error("Failed to load printers from local storage", e);
            const restaurantPrinters = initialPrinters.filter(p => p.restaurantId === restaurantId);
            setPrinters(restaurantPrinters);
        }
    }
  }, [restaurantId]);

  const updateLocalStorage = (data: Printer[]) => {
    if (restaurantId) {
        localStorage.setItem(`printers_${restaurantId}`, JSON.stringify(data));
    }
  };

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

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!restaurantId) return;

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const ipAddress = formData.get("ipAddress") as string;
    const station = formData.get("station") as "kitchen" | "bar" | "dessert" | "cashier";
    const status = formData.get("status") === 'on' ? 'online' : 'offline';
    let updatedPrinters: Printer[];

    if (currentPrinter) {
      updatedPrinters = printers.map(p => p.id === currentPrinter.id ? { ...p, name, ipAddress, station, status } : p);
      toast({ title: "Printer Updated", description: `Successfully updated ${name}.` });
    } else {
      const newPrinter: Printer = { 
        id: `printer-${Date.now()}`,
        restaurantId,
        name,
        ipAddress,
        station,
        status,
       };
      updatedPrinters = [...printers, newPrinter];
      toast({ title: "Printer Created", description: `Successfully created ${name}.` });
    }

    setPrinters(updatedPrinters);
    updateLocalStorage(updatedPrinters);
    setIsFormOpen(false);
    setCurrentPrinter(null);
  };

  const confirmDelete = () => {
    if (currentPrinter) {
        const updatedPrinters = printers.filter(p => p.id !== currentPrinter.id);
        setPrinters(updatedPrinters);
        updateLocalStorage(updatedPrinters);
        toast({ title: "Printer Deleted", description: `Successfully deleted ${currentPrinter.name}.` });
    }
    setIsAlertOpen(false);
    setCurrentPrinter(null);
  };

  if (!restaurantId) {
    return <p>Loading printer configurations...</p>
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

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{currentPrinter ? "Edit Printer" : "Create Printer"}</DialogTitle>
            <DialogDescription>
              {currentPrinter ? "Update the printer details." : "Add a new printer to a station."}
            </DialogDescription>
          </DialogHeader>
          <form id="printer-form" onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Name</Label>
                <Input id="name" name="name" defaultValue={currentPrinter?.name} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="ipAddress" className="text-right">IP Address</Label>
                <Input id="ipAddress" name="ipAddress" defaultValue={currentPrinter?.ipAddress} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="station" className="text-right">Station</Label>
                <Select name="station" defaultValue={currentPrinter?.station}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a station" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="kitchen">Kitchen</SelectItem>
                        <SelectItem value="bar">Bar</SelectItem>
                        <SelectItem value="dessert">Dessert</SelectItem>
                        <SelectItem value="cashier">Cashier</SelectItem>
                    </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="status" className="text-right">Status</Label>
                <Switch id="status" name="status" defaultChecked={currentPrinter?.status === 'online'} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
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
