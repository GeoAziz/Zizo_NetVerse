import 'server-only';

import { GoogleGenAI } from '@google/genai';

export async function generateVisualizationDataUri(
  visualizationType: 'network_map' | 'threat_timeline' | 'geo_distribution'
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required for incident visualization generation.');
  }

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 90_000 },
  });
  const interaction = await client.interactions.create({
    model: 'gemini-nano-banana-3',
    input: `Create a clear, professional cybersecurity ${visualizationType} visualization. Do not include real organization names, credentials, or unsupported facts.`,
    response_format: { type: 'image' },
    store: false,
  });
  const image = interaction.output_image;
  if (!image?.data) {
    throw new Error('Gemini did not return an incident visualization image.');
  }
  return `data:${image.mime_type ?? 'image/png'};base64,${image.data}`;
}
