
// src/ai/flows/generate-incident-report.ts
'use server';
/**
 * @fileOverview An AI agent for generating cybersecurity incident reports with visualizations and rule suggestions.
 *
 * - generateIncidentReport - A function that generates an incident report.
 * - GenerateIncidentReportInput - The input type for the generateIncidentReport function.
 * - GenerateIncidentReportOutput - The return type for the generateIncidentReport function.
 */

import {ai} from '@/ai/genkit';
import {generateVisualizationDataUri} from '@/ai/gemini-image';
import {z} from 'genkit';

const GenerateIncidentReportInputSchema = z.object({
  incidentDescription: z
    .string()
    .describe('A detailed description of the cybersecurity incident.'),
  networkDataSummary: z
    .string()
    .describe(
      'A summary of the network data related to the incident, including relevant statistics and anomalies.'
    ),
  threatIntelData: z
    .string()
    .describe(
      'Threat intelligence data related to the incident, including potential threat actors and their known tactics.'
    ),
  visualizationType: z
    .enum(['network_map', 'threat_timeline', 'geo_distribution'])
    .describe(
      'The type of visualization to generate for the report (network_map, threat_timeline, geo_distribution).'
    ),
});
export type GenerateIncidentReportInput = z.infer<
  typeof GenerateIncidentReportInputSchema
>;

const GenerateIncidentReportOutputSchema = z.object({
  reportTitle: z.string().describe('The title of the generated incident report.'),
  executiveSummary: z
    .string()
    .describe('A concise executive summary of the incident.'),
  detailedAnalysis: z
    .string()
    .describe('A detailed analysis of the incident, including its impact.'),
  recommendations: z
    .string()
    .describe('Recommendations for mitigating the incident and preventing future occurrences.'),
  visualizationDataUri: z
    .string()
    .describe(
      'A data URI containing the visualization as an image (e.g., a network map or threat timeline).'
    ),
  suggestedRuleImprovements: z
    .array(z.string())
    .describe('Defensive policy review suggestions based on the incident analysis.'),
});
const GenerateIncidentReportTextOutputSchema =
  GenerateIncidentReportOutputSchema.omit({visualizationDataUri: true});
export type GenerateIncidentReportOutput = z.infer<
  typeof GenerateIncidentReportOutputSchema
>;

export async function generateIncidentReport(
  input: GenerateIncidentReportInput
): Promise<GenerateIncidentReportOutput> {
  return generateIncidentReportFlow(input);
}

const generateIncidentReportPrompt = ai.definePrompt({
  name: 'generateIncidentReportPrompt',
  input: {schema: GenerateIncidentReportInputSchema},
  output: {schema: GenerateIncidentReportTextOutputSchema},
  prompt: `You are an expert cybersecurity analyst tasked with generating an incident report.

  Based on the provided information, create a comprehensive incident report that includes:

  - A concise report title.
  - An executive summary of the incident.
  - A detailed analysis of the incident, including its impact on the network.
  - Actionable recommendations for mitigating the incident and preventing future occurrences.
  - 1-2 defensive policy review suggestions based on the incident analysis. Do not include executable commands or automatically apply network changes.

  Incident Description: {{{incidentDescription}}}
  Network Data Summary: {{{networkDataSummary}}}
  Threat Intelligence Data: {{{threatIntelData}}}
  Visualization Type: {{{visualizationType}}}

  Ensure the report is clear, concise, and provides valuable insights to cybersecurity professionals.
  Also ensure the report output for executiveSummary, detailedAnalysis, and recommendations is in markdown format.
  The suggestedRuleImprovements should be an array of strings.

  The visualization image is generated separately from this report.
  `, // Ensure proper Handlebars syntax
});

const generateIncidentReportFlow = ai.defineFlow(
  {
    name: 'generateIncidentReportFlow',
    inputSchema: GenerateIncidentReportInputSchema,
    outputSchema: GenerateIncidentReportOutputSchema,
  },
  async input => {
    const {output} = await generateIncidentReportPrompt(input);
    if (!output) {
      throw new Error('Gemini did not return a structured incident report.');
    }
    const visualizationDataUri = await generateVisualizationDataUri(
      input.visualizationType
    );
    return {...output, visualizationDataUri};
  }
);

