
'use server';

/**
 * @fileOverview An AI agent that suggests optimal configuration changes for IoT devices.
 *
 * - suggestConfigurationChanges - A function that suggests configuration changes for IoT devices.
 * - SuggestConfigurationChangesInput - The input type for the suggestConfigurationChanges function.
 * - SuggestConfigurationChangesOutput - The return type for the suggestConfigurationChanges function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestConfigurationChangesInputSchema = z.object({
  deviceId: z.string().describe('The ID of the IoT device.'),
  historicalData: z
    .string()
    .describe(
      'Historical data for the IoT device, including metrics like temperature, pressure, and usage patterns.'
    ),
  anomalyPatterns: z
    .string()
    .describe('Description of anomaly patterns observed in the device data.'),
  language: z.string().optional().describe('The desired language for the suggestions (e.g., "en", "pt-BR"). Defaults to English if not provided.'),
});
export type SuggestConfigurationChangesInput = z.infer<
  typeof SuggestConfigurationChangesInputSchema
>;

const SuggestConfigurationChangesOutputSchema = z.object({
  suggestedChanges: z
    .string()
    .describe(
      'A list of suggested configuration changes to improve device performance and prevent future issues, in the requested language.'
    ),
  reasoning: z
    .string()
    .describe(
      'The AI’s reasoning behind the suggested configuration changes, explaining how they address the identified anomaly patterns, in the requested language.'
    ),
  confidenceScore: z
    .number()
    .describe(
      'A confidence score (0-1) indicating the AI’s confidence in the suggested changes.'
    ),
});
export type SuggestConfigurationChangesOutput = z.infer<
  typeof SuggestConfigurationChangesOutputSchema
>;

export async function suggestConfigurationChanges(
  input: SuggestConfigurationChangesInput
): Promise<SuggestConfigurationChangesOutput> {
  return suggestConfigurationChangesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestConfigurationChangesPrompt',
  input: {schema: SuggestConfigurationChangesInputSchema},
  output: {schema: SuggestConfigurationChangesOutputSchema},
  prompt: `You are an AI expert in IoT device optimization. Analyze the historical data and anomaly patterns for the given IoT device and suggest optimal configuration changes to improve its performance and prevent future issues.

Please provide the suggestions and reasoning in the following language: {{#if language}}{{language}}{{else}}English{{/if}}.

Device ID: {{{deviceId}}}
Historical Data: {{{historicalData}}}
Anomaly Patterns: {{{anomalyPatterns}}}

Output format: 
{
  "suggestedChanges": "",
  "reasoning": "",
  "confidenceScore": 0.0
}`,
});

const suggestConfigurationChangesFlow = ai.defineFlow(
  {
    name: 'suggestConfigurationChangesFlow',
    inputSchema: SuggestConfigurationChangesInputSchema,
    outputSchema: SuggestConfigurationChangesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
