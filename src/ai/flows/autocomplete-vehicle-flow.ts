
'use server';
/**
 * @fileOverview A flow for autocompleting vehicle listing fields.
 */

import { ai } from '@/ai/genkit';
import { Brand, Model, Country, NewVehicleListing } from '@/lib/types';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { z } from 'zod';

const AutocompleteInputSchema = z.object({
  step: z.number().describe('The current step of the wizard.'),
  listing: z.any().describe('The current state of the vehicle listing.'),
  brandId: z.string().optional(),
  modelId: z.string().optional(),
  year: z.number().optional(),
  condition: z.string().optional(),
  countryId: z.string().optional(),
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
    contextJson: z.string().describe('Additional context data from Firebase as a JSON string. May include brand, model, and applicable features info.'),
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

    Additional Context from Database:
    \`\`\`json
    {{{contextJson}}}
    \`\`\`

    - If step is 1 (Basic Info): Based on Brand, Model, Year, Condition, and Country, suggest a compelling 'title', a realistic 'price' (as a number), and a descriptive 'sellerDescription'. If the country is 'Costa Rica', the currency should be in Colones (e.g., 15,000,000). For other countries, use USD. The JSON output should be: { "title": "...", "price": ..., "sellerDescription": "..." }.
    - If step is 2 (General Features): Based on the vehicle type, brand, and model, and using the provided context of applicable general features, suggest appropriate values for these features. For example, for a Toyota sedan, suggest common features like '4' for doors, 'Automática' for transmission, 'Gasolina' for fuel type. The output should be a single JSON object where keys are the feature IDs and values are the suggested inputs. Example: { "generalFeatures.featureId1": "4", "generalFeatures.featureId2": "Automática" }.
    - If step is 3 (Additional Features): Based on the vehicle type, brand, model, and year, suggest a list of relevant additional feature IDs to be checked. The output should be a JSON object with a single key "additionalFeatureIds" containing an array of strings. Example: { "additionalFeatureIds": ["featId1", "featId2"] }.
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
    const { listing, step, brandId, modelId, countryId, year, condition } = input;
    let context = {};

    // Fetch additional context from Firebase based on the current step and listing data
    if (step === 1 && brandId && modelId && countryId) {
        const brandDocRef = doc(db, "brands", brandId);
        const modelDocRef = doc(db, "models", modelId);
        const countryDocRef = doc(db, "countries", countryId);
        
        const [brandDoc, modelDoc, countryDoc] = await Promise.all([
            getDoc(brandDocRef),
            getDoc(modelDocRef),
            getDoc(countryDocRef)
        ]);
        
        context = {
            brand: brandDoc.data() as Brand,
            model: modelDoc.data() as Model,
            country: countryDoc.data() as Country,
            year,
            condition,
        };
    } else if (step === 2 && listing.vehicleTypeId) {
        const { getDocs, query, collection, where } = await import('firebase/firestore');
        const featuresQuery = query(collection(db, "vehicleFeatures"), where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId));
        const featuresSnapshot = await getDocs(featuresQuery);
        const applicableFeatures = featuresSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
        context = { applicableFeatures };
    }

    const listingJson = JSON.stringify(listing, null, 2);
    const contextJson = JSON.stringify(context, null, 2);

    const { output } = await autocompletePrompt({ step, listingJson, contextJson });
    return output!;
  }
);
