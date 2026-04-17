
"use client";

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
  } from "@/components/ui/accordion";
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import type { Order } from '@/lib/types';
import { batchKitchenOrders, type KitchenOrderBatchingOutput } from '@/ai/flows/kitchen-order-batching-ai';
import { useToast } from '@/hooks/use-toast';

interface AiBatcherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pendingOrders: Order[];
}

export function AiBatcher({ open, onOpenChange, pendingOrders }: AiBatcherProps) {
  const [batchResult, setBatchResult] = useState<KitchenOrderBatchingOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open && pendingOrders.length > 0) {
      const runBatcher = async () => {
        setIsLoading(true);
        setBatchResult(null);
        try {
          const formattedOrders = pendingOrders.map(o => ({
            id: o.id,
            items: o.items.map(i => ({
                name: i.name,
                quantity: i.quantity,
                station: i.station
            }))
          }));
          const result = await batchKitchenOrders({ pendingOrders: formattedOrders });
          setBatchResult(result);
        } catch (error) {
          console.error("AI Batching Error:", error);
          toast({ variant: 'destructive', title: 'AI Error', description: 'Could not generate batch suggestions.' });
        } finally {
          setIsLoading(false);
        }
      };
      runBatcher();
    }
  }, [open, pendingOrders, toast]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>AI Order Batch Suggestions</DialogTitle>
          <DialogDescription>
            The AI has analyzed pending orders and suggests the following batches for optimal kitchen efficiency.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 max-h-[60vh] overflow-y-auto">
          {isLoading && (
             <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-16 w-full" />
             </div>
          )}
          {batchResult && (
             <Accordion type="multiple" defaultValue={batchResult.suggestedBatches.map(b => b.batchId)} className="w-full">
                {batchResult.suggestedBatches.length === 0 && <p className="text-muted-foreground text-center">No batching suggestions at this time.</p>}
                {batchResult.suggestedBatches.map(batch => (
                    <AccordionItem key={batch.batchId} value={batch.batchId}>
                        <AccordionTrigger>
                            <div className="flex items-center gap-4">
                                <span className="font-bold text-lg capitalize">{batch.station} Batch</span>
                                <Badge>{batch.ordersInBatch.length} Orders</Badge>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="space-y-4">
                            <p className="text-sm text-muted-foreground italic">{batch.reason}</p>
                            <div>
                                <h4 className="font-semibold mb-2">Items to Prepare:</h4>
                                <ul className="list-disc pl-5 space-y-1">
                                {batch.itemsToPrepare.map(item => (
                                    <li key={item.name}>
                                        <span className="font-bold">{item.quantity}x</span> {item.name}
                                        <span className="text-xs text-muted-foreground ml-2">(from orders: {item.orderIds.join(', ').replace(/order-/g, '#')})</span>
                                    </li>
                                ))}
                                </ul>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                ))}
             </Accordion>
          )}
          {!isLoading && !batchResult && <p className="text-muted-foreground text-center">No pending orders to batch.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
