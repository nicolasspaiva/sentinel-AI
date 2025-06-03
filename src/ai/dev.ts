import { config } from 'dotenv';
config();

import '@/ai/flows/generate-anomaly-explanation.ts';
import '@/ai/flows/suggest-configuration-changes.ts';
import '@/ai/flows/summarize-device-data.ts';