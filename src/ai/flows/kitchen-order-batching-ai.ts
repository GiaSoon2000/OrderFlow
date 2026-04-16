'use server';
/**
 * @fileOverview An AI agent for batching kitchen orders.
 *
 * - batchKitchenOrders - A function that handles the AI-powered kitchen order batching process.
 * - KitchenOrderBatchingInput - The input type for the batchKitchenOrders function.
 * - KitchenOrderBatchingOutput - The return type for the batchKitchenOrders function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const KitchenOrderItemSchema = z.object({
  name: z.string().describe('The name of the menu item.'),
  quantity: z.number().int().positive().describe('The quantity of the item.'),
  station: z.enum(['kitchen', 'bar', 'dessert']).describe('The preparation station for this item.'),
});

const KitchenOrderSchema = z.object({
  id: z.string().describe('Unique identifier for the order.'),
  items: z.array(KitchenOrderItemSchema).describe('List of items in the order.'),
});

const KitchenOrderBatchingInputSchema = z.object({
  pendingOrders: z.array(KitchenOrderSchema).describe('An array of pending orders, each with its items and their respective preparation stations.'),
});
export type KitchenOrderBatchingInput = z.infer<typeof KitchenOrderBatchingInputSchema>;

const BatchedOrderItemSchema = z.object({
  name: z.string().describe('The name of the menu item.'),
  quantity: z.number().int().positive().describe('The total quantity of this item across all orders in the batch.'),
  orderIds: z.array(z.string()).describe('An array of order IDs that include this item in the current batch.'),
});

const SuggestedBatchSchema = z.object({
  batchId: z.string().describe('Unique identifier for the suggested batch (e.g., "kitchen_batch_1").'),
  station: z.enum(['kitchen', 'bar', 'dessert']).describe('The primary preparation station for this batch.'),
  reason: z.string().describe('A brief explanation for this grouping (e.g., "Common items: Burger, Fries", "Same station and items").'),
  ordersInBatch: z.array(z.string()).describe('An array of order IDs included in this batch.'),
  itemsToPrepare: z.array(BatchedOrderItemSchema).describe('Consolidated list of items and their total quantities to prepare for this batch, along with the original order IDs.'),
});

const KitchenOrderBatchingOutputSchema = z.object({
  suggestedBatches: z.array(SuggestedBatchSchema).describe('An array of suggested batches, optimized for preparation efficiency.'),
});
export type KitchenOrderBatchingOutput = z.infer<typeof KitchenOrderBatchingOutputSchema>;

export async function batchKitchenOrders(input: KitchenOrderBatchingInput): Promise<KitchenOrderBatchingOutput> {
  return kitchenOrderBatchingFlow(input);
}

const kitchenOrderBatchingPrompt = ai.definePrompt({
  name: 'kitchenOrderBatchingPrompt',
  input: { schema: KitchenOrderBatchingInputSchema },
  output: { schema: KitchenOrderBatchingOutputSchema },
  prompt: `You are an expert kitchen manager AI. Your task is to analyze incoming pending food orders and suggest optimal groupings (batches) for efficient preparation and printing. 

Focus on these criteria:
1.  **Station Grouping**: Group items primarily by their assigned 'station' (kitchen, bar, dessert).
2.  **Item Commonality**: Within each station, identify common items across multiple orders to suggest preparing them together.
3.  **Efficiency**: The goal is to minimize steps, reduce redundant tasks, and streamline the cooking process.

Input:
{{{JSON.stringify pendingOrders}}}

Instructions:
-   Create separate batches for different stations.
-   For each batch, list the 'ordersInBatch' (their IDs) and consolidate 'itemsToPrepare' by summing quantities for common items. Each consolidated item should also list the 'orderIds' it belongs to.
-   Provide a 'reason' for each batch.
-   Ensure all items from all pending orders are accounted for in the suggested batches.
-   Return the output in the specified JSON format.
`,
});

const kitchenOrderBatchingFlow = ai.defineFlow(
  {
    name: 'kitchenOrderBatchingFlow',
    inputSchema: KitchenOrderBatchingInputSchema,
    outputSchema: KitchenOrderBatchingOutputSchema,
  },
  async (input) => {
    const { output } = await kitchenOrderBatchingPrompt(input);
    return output!;
  }
);
