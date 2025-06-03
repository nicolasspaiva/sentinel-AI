'use server';

/**
 * @fileOverview Generates human-readable explanations for detected anomalies in IoT device data.
 *
 * - generateAnomalyExplanation - A function that generates an explanation for a given anomaly.
 * - GenerateAnomalyExplanationInput - The input type for the generateAnomalyExplanation function.
 * - GenerateAnomalyExplanationOutput - The return type for the generateAnomalyExplanation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateAnomalyExplanationInputSchema = z.object({
  deviceId: z.string().describe('The ID of the IoT device.'),
  timestamp: z.string().describe('The timestamp of the anomaly detection.'),
  metrics: z.record(z.number()).describe('The metrics of the IoT device at the time of the anomaly, as a map of metric name to value.'),
  expectedValues: z.record(z.number()).describe('The expected values of the metrics at the time of the anomaly, as a map of metric name to value.'),
  anomalyScore: z.number().describe('The anomaly score assigned to the data point.'),
});
export type GenerateAnomalyExplanationInput = z.infer<typeof GenerateAnomalyExplanationInputSchema>;

const GenerateAnomalyExplanationOutputSchema = z.object({
  explanation: z.string().describe('A human-readable explanation of why the anomaly was flagged.'),
});
export type GenerateAnomalyExplanationOutput = z.infer<typeof GenerateAnomalyExplanationOutputSchema>;

export async function generateAnomalyExplanation(
  input: GenerateAnomalyExplanationInput
): Promise<GenerateAnomalyExplanationOutput> {
  return generateAnomalyExplanationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAnomalyExplanationPrompt',
  input: {schema: GenerateAnomalyExplanationInputSchema},
  output: {schema: GenerateAnomalyExplanationOutputSchema},
  prompt: `You are an AI expert in explaining anomalies in IoT device data.

  You are provided with the device ID, timestamp, metrics, expected values, and anomaly score for a detected anomaly.
  Your task is to generate a concise and human-readable explanation of why the anomaly was flagged.

  Here is the information about the anomaly:
  Device ID: {{deviceId}}
  Timestamp: {{timestamp}}
  Anomaly Score: {{anomalyScore}}

  Metrics:
  {{#each metrics}}
  - {{@key}}: {{@value}}
  {{/each}}

  Expected Values:
  {{#each expectedValues}}
  - {{@key}}: {{@value}}
  {{/each}}

  Based on this information, explain why the anomaly was flagged:
  `,
});

const generateAnomalyExplanationFlow = ai.defineFlow(
  {
    name: 'generateAnomalyExplanationFlow',
    inputSchema: GenerateAnomalyExplanationInputSchema,
    outputSchema: GenerateAnomalyExplanationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
