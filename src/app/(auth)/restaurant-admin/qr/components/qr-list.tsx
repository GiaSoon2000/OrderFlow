"use client";

import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Copy, Loader2, PlusCircle, MoreHorizontal } from 'lucide-react';
import type { QRTable } from '@/lib/types';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { forceResetUI } from '@/lib/utils';

export function QrList() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [origin, setOrigin] = useState('');
    const [tables, setTables] = useState<QRTable[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [currentTable, setCurrentTable] = useState<QRTable | null>(null);
    const restaurantId = user?.restaurantId;

    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    const fetchTables = useCallback(async () => {
      if (!restaurantId) return;
      setLoading(true);
      try {
        const q = query(collection(db, 'qrTables'), where('restaurantId', '==', restaurantId));
        const querySnapshot = await getDocs(q);
        const restaurantTables = querySnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as QRTable[];
        setTables(restaurantTables.sort((a, b) => a.tableName.localeCompare(b.tableName)));
      } catch (error) {
        console.error("Error fetching QR tables:", error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Could not load QR code data.'
        });
      } finally {
        setLoading(false);
      }
    }, [restaurantId, toast]);

    useEffect(() => {
        fetchTables();
    }, [fetchTables]);

    const handleCreate = () => {
        setCurrentTable(null);
        setIsFormOpen(true);
    }

    const handleEdit = (table: QRTable) => {
        setCurrentTable(table);
        setIsFormOpen(true);
    }

    const handleDelete = (table: QRTable) => {
        setCurrentTable(table);
        setIsAlertOpen(true);
    }
    
    const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!restaurantId || isSubmitting) return;

        setIsSubmitting(true);
        const formData = new FormData(e.currentTarget);
        const tableName = formData.get('tableName') as string;

        if (!tableName) {
            toast({ variant: 'destructive', title: 'Table name is required' });
            setIsSubmitting(false);
            return;
        }

        try {
            if (currentTable) { // Editing
                const tableRef = doc(db, 'qrTables', currentTable.id);
                await updateDoc(tableRef, { tableName });
                toast({ title: 'Table Updated', description: `Successfully updated ${tableName}.` });
            } else { // Creating
                await addDoc(collection(db, 'qrTables'), {
                    tableName,
                    restaurantId,
                    status: 'active',
                    qrUrl: '' // This can be generated on the fly
                });
                toast({ title: 'Table Created', description: `Successfully created ${tableName}.` });
            }
            fetchTables();
            setIsFormOpen(false);
            // Buffered reset to prevent cleanup race condition
            setTimeout(() => {
                setCurrentTable(null);
                forceResetUI();
            }, 400);
        } catch (error) {
            console.error("Error saving table:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not save table.' });
        } finally {
            setIsSubmitting(false);
        }
    }

    const confirmDelete = async () => {
        if (!currentTable) return;
        try {
            await deleteDoc(doc(db, 'qrTables', currentTable.id));
            toast({ title: "Table Deleted", description: `${currentTable.tableName} has been removed.` });
            fetchTables();
        } catch (error) {
            console.error("Error deleting table:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not delete table.' });
        }
        setIsAlertOpen(false);
        setTimeout(() => {
            setCurrentTable(null);
            forceResetUI();
        }, 400);
    };

    const handleFormOpenChange = (open: boolean) => {
        setIsFormOpen(open);
        if (!open) {
            setTimeout(() => {
                setCurrentTable(null);
                forceResetUI();
            }, 400);
        }
    }

    const getQrUrl = (table: QRTable) => {
        if (!origin || !restaurantId) return '';
        const orderUrl = new URL('/order', origin);
        orderUrl.searchParams.set('restaurantId', restaurantId);
        orderUrl.searchParams.set('tableId', table.id);
        return orderUrl.toString();
    }
    
    const getQrImageUrl = (url: string) => {
        if (!url) return 'https://placehold.co/150x150?text=...';
        const qrApiUrl = new URL('https://api.qrserver.com/v1/create-qr-code/');
        qrApiUrl.searchParams.set('size', '150x150');
        qrApiUrl.searchParams.set('data', url);
        return qrApiUrl.toString();
    }

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({ title: "Copied to clipboard!" });
    }

    if (loading) {
        return (
          <div className="flex justify-center items-center p-10">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        );
    }

    return (
        <>
            <div className="flex justify-end mb-4">
                <Button onClick={handleCreate}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add New Table
                </Button>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {tables.length === 0 && <p className="text-muted-foreground col-span-full text-center">No tables created yet.</p>}
                {tables.map(table => {
                    const orderUrl = getQrUrl(table);
                    const qrImageUrl = getQrImageUrl(orderUrl);
                    return (
                        <Card key={table.id}>
                            <CardHeader>
                                <CardTitle className="flex justify-between items-center">
                                    <span>{table.tableName}</span>
                                    <Badge variant={table.status === 'active' ? 'default' : 'secondary'}>{table.status}</Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col items-center gap-4">
                                <div className="rounded-lg overflow-hidden">
                                    <Image
                                        src={qrImageUrl}
                                        alt={`QR Code for ${table.tableName}`}
                                        width={150}
                                        height={150}
                                    />
                                </div>
                                <div className="w-full space-y-2">
                                    <p className="text-xs text-muted-foreground">Ordering URL</p>
                                    <div className="flex items-center gap-2">
                                        <Input readOnly value={orderUrl} className="text-xs h-8" />
                                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => copyToClipboard(orderUrl)} disabled={!orderUrl}>
                                            <Copy className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                             <CardFooter className="flex justify-end">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button aria-haspopup="true" size="icon" variant="ghost">
                                        <MoreHorizontal className="h-4 w-4" />
                                        <span className="sr-only">Toggle menu</span>
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => handleEdit(table)}>Edit</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDelete(table)} className="text-destructive">Delete</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </CardFooter>
                        </Card>
                    )
                })}
            </div>
            
            <Dialog open={isFormOpen} onOpenChange={handleFormOpenChange}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{currentTable ? "Edit Table" : "Add New Table"}</DialogTitle>
                        <DialogDescription>
                            {currentTable ? "Update the name of this table." : "Create a new QR code for a table."}
                        </DialogDescription>
                    </DialogHeader>
                    <form id="qr-table-form" onSubmit={handleFormSubmit}>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="tableName">Table Name</Label>
                                <Input id="tableName" name="tableName" defaultValue={currentTable?.tableName} required />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => handleFormOpenChange(false)}>Cancel</Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={isAlertOpen} onOpenChange={(v) => { setIsAlertOpen(v); if(!v) { forceResetUI(); } }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the table and its associated QR code.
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
