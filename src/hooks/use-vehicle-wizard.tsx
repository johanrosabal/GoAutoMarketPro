
"use client";

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from 'react';
import type { NewVehicleListing } from '@/lib/types';

interface VehicleWizardContextType {
    currentStep: number;
    listing: Partial<NewVehicleListing>;
    showAutocomplete: boolean;
    setShowAutocomplete: Dispatch<SetStateAction<boolean>>;
    nextStep: () => void;
    prevStep: () => void;
    goToStep: (step: number) => void;
    updateListing: (data: Partial<NewVehicleListing>) => void;
    resetWizard: () => void;
}

const VehicleWizardContext = createContext<VehicleWizardContextType | undefined>(undefined);

const initialState: Partial<NewVehicleListing> = {
    // Basic Info
    countryId: "",
    listingType: 'SALE',
    condition: 'USED',
    title: "",
    sellerDescription: "",
    price: 0,
    negotiable: false,
    year: undefined,
    vehicleTypeId: "",
    brandId: "",
    modelId: "",
    // Features
    generalFeatures: {},
    additionalFeatureIds: [],
    // Gallery
    gallery: {},
    // Plan
    subscriptionPlanId: "",
    specialTagIds: [],
    // Meta
    status: 'DRAFT'
};

export function VehicleWizardProvider({ children }: { children: ReactNode }) {
    const [currentStep, setCurrentStep] = useState(1);
    const [listing, setListing] = useState<Partial<NewVehicleListing>>(initialState);
    const [showAutocomplete, setShowAutocomplete] = useState(false);

    const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 5));
    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
    const goToStep = (step: number) => setCurrentStep(step);
    
    const updateListing = (data: Partial<NewVehicleListing>) => {
        setListing(prev => ({ ...prev, ...data }));
    };

    const resetWizard = () => {
        setCurrentStep(1);
        setListing(initialState);
        setShowAutocomplete(false);
    };

    return (
        <VehicleWizardContext.Provider value={{ currentStep, listing, showAutocomplete, setShowAutocomplete, nextStep, prevStep, goToStep, updateListing, resetWizard }}>
            {children}
        </VehicleWizardContext.Provider>
    );
}

export function useVehicleWizard() {
    const context = useContext(VehicleWizardContext);
    if (context === undefined) {
        throw new Error('useVehicleWizard must be used within a VehicleWizardProvider');
    }
    return context;
}
