'use server';
/**
 * @fileOverview An AI assistant for generating appealing and concise menu item descriptions.
 *
 * - generateMenuItemDescription - A function that handles the menu item description generation process.
 * - MenuItemDescriptionGeneratorInput - The input type for the generateMenuItemDescription function.
 * - MenuItemDescriptionGeneratorOutput - The return type for the generateMenuItemDescription function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MenuItemDescriptionGeneratorInputSchema = z.object({
  name: z.string().describe('The name of the menu item.'),
  characteristics: z.string().optional().describe('Key characteristics or ingredients of the menu item, if any.'),
});
export type MenuItemDescriptionGeneratorInput = z.infer<typeof MenuItemDescriptionGeneratorInputSchema>;

const MenuItemDescriptionGeneratorOutputSchema = z.object({
  description: z.string().describe('An appealing and concise description for the menu item.'),
});
export type MenuItemDescriptionGeneratorOutput = z.infer<typeof MenuItemDescriptionGeneratorOutputSchema>;

export async function generateMenuItemDescription(input: MenuItemDescriptionGeneratorInput): Promise<MenuItemDescriptionGeneratorOutput> {
  return menuItemDescriptionGeneratorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'menuItemDescriptionGeneratorPrompt',
  input: {schema: MenuItemDescriptionGeneratorInputSchema},
  output: {schema: MenuItemDescriptionGeneratorOutputSchema},
  prompt: `You are an AI assistant specialized in writing appealing and concise descriptions for restaurant menu items.

Based on the following information, generate a short, attractive, and concise description for a menu item. Focus on making it sound delicious and enticing to customers.

Menu Item Name: {{{name}}}
{{#if characteristics}}Key Characteristics: {{{characteristics}}}{{/if}}

Generate the description in a friendly and inviting tone.`,
});

const menuItemDescriptionGeneratorFlow = ai.defineFlow(
  {
    name: 'menuItemDescriptionGeneratorFlow',
    inputSchema: MenuItemDescriptionGeneratorInputSchema,
    outputSchema: MenuItemDescriptionGeneratorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
