
"use client";

import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Copy, Loader2 } from 'lucide-react';
import type { QRTable } from '@/lib/types';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

export function QrList() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [origin, setOrigin] = useState('');
    const [tables, setTables] = useState<QRTable[]>([]);
    const [loading, setLoading] = useState(true);
    const restaurantId = user?.restaurantId;

    useEffect(() => {
        // This ensures window is defined, preventing SSR issues.
        setOrigin(window.location.origin);
    }, []);

    const fetchTables = useCallback(async () => {
      if (!restaurantId) return;
      setLoading(true);
      try {
        const q = query(collection(db, 'qrTables'), where('restaurantId', '==', restaurantId));
        const querySnapshot = await getDocs(q);
        const restaurantTables = querySnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as QRTable[];
        setTables(restaurantTables);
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
    
    if (tables.length === 0) {
      return <p className="text-muted-foreground">No QR code tables found for this restaurant. You can add some via the seed script.</p>
    }

    return (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
                    </Card>
                )
            })}
        </div>
    );
}
