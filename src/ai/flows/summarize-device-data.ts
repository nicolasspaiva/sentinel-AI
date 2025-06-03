
'use server';

/**
 * @fileOverview Summarizes device data to highlight KPIs and potential issues.
 *
 * - summarizeDeviceData - A function that generates a summarized report of device data.
 * - SummarizeDeviceDataInput - The input type for the summarizeDeviceData function.
 * - SummarizeDeviceDataOutput - The return type for the summarizeDeviceData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeDeviceDataInputSchema = z.object({
  deviceData: z
    .string()
    .describe(
      'A string containing the device data, including metrics such as temperature, pressure, etc.'
    ),
  language: z.string().optional().describe('The desired language for the summary (e.g., "en", "pt-BR"). Defaults to English if not provided.'),
});
export type SummarizeDeviceDataInput = z.infer<typeof SummarizeDeviceDataInputSchema>;

const SummarizeDeviceDataOutputSchema = z.object({
  summary: z.string().describe('A summarized report of the device data in the requested language.'),
});
export type SummarizeDeviceDataOutput = z.infer<typeof SummarizeDeviceDataOutputSchema>;

export async function summarizeDeviceData(input: SummarizeDeviceDataInput): Promise<SummarizeDeviceDataOutput> {
  return summarizeDeviceDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeDeviceDataPrompt',
  input: {schema: SummarizeDeviceDataInputSchema},
  output: {schema: SummarizeDeviceDataOutputSchema},
  prompt: `You are an AI expert in analyzing IoT device data.

  Given the following device data, generate a concise summary highlighting key performance indicators and potential issues. Focus on providing actionable insights for the user.

  Please provide the summary in the following language: {{#if language}}{{language}}{{else}}English{{/if}}.

  Device Data: {{{deviceData}}}`,
});

const summarizeDeviceDataFlow = ai.defineFlow(
  {
    name: 'summarizeDeviceDataFlow',
    inputSchema: SummarizeDeviceDataInputSchema,
    outputSchema: SummarizeDeviceDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
