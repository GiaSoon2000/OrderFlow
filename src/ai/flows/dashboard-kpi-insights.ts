'use server';
/**
 * @fileOverview Provides AI-generated summaries and actionable insights for Key Performance Indicators (KPIs)
 * on admin dashboards. This flow is used by World, Country, and Restaurant Administrators.
 *
 * - dashboardKpiInsights - A function that generates KPI summaries and insights.
 * - DashboardKpiInsightsInput - The input type for the dashboardKpiInsights function.
 * - DashboardKpiInsightsOutput - The return type for the dashboardKpiInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DashboardKpiInsightsInputSchema = z.object({
  adminRole: z
    .enum(['WorldAdmin', 'CountryAdmin', 'RestaurantAdmin'])
    .describe('The role of the administrator requesting insights (WorldAdmin, CountryAdmin, or RestaurantAdmin).'),
  timeframe: z
    .string()
    .describe('The time period for which the KPI data is provided (e.g., "daily", "weekly", "monthly", "yearly").'),
  kpiData: z
    .record(z.string(), z.any())
    .describe('A JSON object containing various KPI metrics and their values for the specified timeframe.'),
});
export type DashboardKpiInsightsInput = z.infer<typeof DashboardKpiInsightsInputSchema>;

const DashboardKpiInsightsOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the key performance indicators and trends.'),
  actionableInsights: z.array(z.string()).describe('A list of actionable recommendations or observations based on the KPI data.'),
});
export type DashboardKpiInsightsOutput = z.infer<typeof DashboardKpiInsightsOutputSchema>;

export async function dashboardKpiInsights(input: DashboardKpiInsightsInput): Promise<DashboardKpiInsightsOutput> {
  return dashboardKpiInsightsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dashboardKpiInsightsPrompt',
  input: {schema: DashboardKpiInsightsInputSchema},
  output: {schema: DashboardKpiInsightsOutputSchema},
  prompt: `You are a highly analytical business consultant specializing in the restaurant industry. Your task is to analyze key performance indicators (KPIs) and provide a concise summary along with actionable insights.

Here is the context:
Admin Role: {{{adminRole}}}
Timeframe: {{{timeframe}}}

Analyze the following KPI data:

KPI Data: {{{JSON.stringify kpiData}}}

Based on the admin's role and the provided data, generate:
1. A clear, objective summary of the performance for the given timeframe.
2. A list of specific, actionable insights or recommendations to improve performance, capitalize on strengths, or address weaknesses.

Keep the summary concise and the insights direct and practical. Focus on identifying trends, anomalies, and opportunities relevant to a {{{adminRole}}} operating within the {{{timeframe}}} context.`,
});

const dashboardKpiInsightsFlow = ai.defineFlow(
  {
    name: 'dashboardKpiInsightsFlow',
    inputSchema: DashboardKpiInsightsInputSchema,
    outputSchema: DashboardKpiInsightsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
