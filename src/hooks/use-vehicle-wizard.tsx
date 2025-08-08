
"use client";

import { createContext, useContext, useState, ReactNode } from 'react';
import type { NewVehicleListing } from '@/lib/types';

interface VehicleWizardContextType {
    currentStep: number;
    listing: Partial<NewVehicleListing>;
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
    year: new Date().getFullYear(),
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

    const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 5));
    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
    const goToStep = (step: number) => setCurrentStep(step);
    
    const updateListing = (data: Partial<NewVehicleListing>) => {
        setListing(prev => ({ ...prev, ...data }));
    };

    const resetWizard = () => {
        setCurrentStep(1);
        setListing(initialState);
    };

    return (
        <VehicleWizardContext.Provider value={{ currentStep, listing, nextStep, prevStep, goToStep, updateListing, resetWizard }}>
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
