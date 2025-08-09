
'use server';
/**
 * @fileOverview A flow for autocompleting vehicle listing fields.
 */

import { ai } from '@/ai/genkit';
import { NewVehicleListing } from '@/lib/types';
import { z } from 'zod';

const AutocompleteInputSchema = z.object({
  step: z.number().describe('The current step of the wizard.'),
  listing: z.any().describe('The current state of the vehicle listing.'),
});
export type AutocompleteInput = z.infer<typeof AutocompleteInputSchema>;

const AutocompleteOutputSchema = z.any();
export type AutocompleteOutput = z.infer<typeof AutocompleteOutputSchema>;


export async function autocompleteVehicleStep(input: AutocompleteInput): Promise<AutocompleteOutput> {
  return autocompleteVehicleFlow(input);
}

const autocompletePrompt = ai.definePrompt({
  name: 'autocompleteVehiclePrompt',
  input: { schema: z.object({
    step: AutocompleteInputSchema.shape.step,
    listingJson: z.string().describe('The current state of the vehicle listing as a JSON string.'),
  })},
  output: { schema: AutocompleteOutputSchema },
  prompt: `
    You are an expert car seller assistant. Your task is to autocomplete the fields for a vehicle listing form based on the provided step and existing listing data.
    Only return a single JSON object with the suggested values for the fields belonging to the current step.

    Current Step: {{{step}}}
    Existing Listing Data:
    \`\`\`json
    {{{listingJson}}}
    \`\`\`

    - If step is 1 (Basic Info): Given Brand, Model, Year, and Condition, suggest a compelling 'title', a realistic 'price' (as a number), and a descriptive 'sellerDescription'. If country is 'Costa Rica', the currency should be in Colones (e.g., 15,000,000). For other countries, use USD. The JSON output should be: { "title": "...", "price": ..., "sellerDescription": "..." }.
    - If step is 2 (General Features): Given the vehicle type, brand, and model, suggest appropriate values for the provided general feature fields. For example, for a Toyota sedan, suggest common features like '4' for doors, 'Automática' for transmission, 'Gasolina' for fuel type. The output should be a single JSON object where keys are the feature IDs and values are the suggested inputs. Example: { "featureId1": "4", "featureId2": "Automática" }.
    - If step is 3 (Additional Features): Based on the vehicle type, brand, model, and year, suggest a list of relevant additional feature IDs to be checked. For a luxury sedan, you might suggest features related to comfort and technology. The output should be a JSON object with a single key "additionalFeatureIds" containing an array of strings. Example: { "additionalFeatureIds": ["featId1", "featId2"] }.
    - If step is 4 (Gallery): This step is for image uploads, so you don't need to return anything. Return an empty JSON object.
    - If step is 5 (Upgrades): Suggest a 'subscriptionPlanId' (usually the default or most common one) and an array of 'specialTagIds' that might apply, like "Urgente" or "Oferta". The output should be a JSON object. Example: { "subscriptionPlanId": "planId1", "specialTagIds": ["tagId1"] }.

    Provide a valid JSON object with the suggested values for the current step ONLY.
  `,
});

const autocompleteVehicleFlow = ai.defineFlow(
  {
    name: 'autocompleteVehicleFlow',
    inputSchema: AutocompleteInputSchema,
    outputSchema: AutocompleteOutputSchema,
  },
  async (input) => {
    const listingJson = JSON.stringify(input.listing, null, 2);
    const { output } = await autocompletePrompt({ step: input.step, listingJson });
    return output!;
  }
);
