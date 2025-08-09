
'use server';
/**
 * @fileOverview A flow for generating a vehicle listing title.
 *
 * - generateTitle - A function that generates a compelling vehicle listing title.
 * - GenerateTitleInput - The input type for the generateTitle function.
 * - GenerateTitleOutput - The return type for the generateTitle function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const GenerateTitleInputSchema = z.object({
  brandName: z.string().describe('The brand of the vehicle.'),
  modelName: z.string().describe('The model of the vehicle.'),
  year: z.number().describe('The year of the vehicle.'),
  condition: z.string().describe('The condition of the vehicle (e.g., New, Used).'),
});
export type GenerateTitleInput = z.infer<typeof GenerateTitleInputSchema>;

const GenerateTitleOutputSchema = z.object({
    title: z.string().describe('The generated vehicle listing title.'),
});
export type GenerateTitleOutput = z.infer<typeof GenerateTitleOutputSchema>;


export async function generateTitle(input: GenerateTitleInput): Promise<GenerateTitleOutput> {
  return generateTitleFlow(input);
}

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: {schema: GenerateTitleInputSchema},
  output: {schema: GenerateTitleOutputSchema},
  prompt: `You are an expert in creating compelling and effective vehicle sale listings.
  Based on the following vehicle details, generate a concise and attractive title for the listing.
  The title should be in Spanish and should be less than 100 characters.

  Vehicle Details:
  - Brand: {{{brandName}}}
  - Model: {{{modelName}}}
  - Year: {{{year}}}
  - Condition: {{{condition}}}

  Generate a title that is both descriptive and appealing to potential buyers.
  `,
});

const generateTitleFlow = ai.defineFlow(
  {
    name: 'generateTitleFlow',
    inputSchema: GenerateTitleInputSchema,
    outputSchema: GenerateTitleOutputSchema,
  },
  async (input) => {
    const {output} = await generateTitlePrompt(input);
    return output!;
  }
);
