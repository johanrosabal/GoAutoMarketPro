
"use client";

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from '@/lib/firebase';
import type { NewVehicleListing } from '@/lib/types';
import { useToast } from './use-toast';

interface VehicleWizardContextType {
    currentStep: number;
    listing: Partial<NewVehicleListing>;
    showAutocomplete: boolean;
    isSaving: boolean;
    setShowAutocomplete: Dispatch<SetStateAction<boolean>>;
    nextStep: () => void;
    prevStep: () => void;
    goToStep: (step: number) => void;
    updateListing: (data: Partial<NewVehicleListing>) => void;
    saveListingAsDraft: () => Promise<void>;
    resetWizard: () => void;
}

const VehicleWizardContext = createContext<VehicleWizardContextType | undefined>(undefined);

const initialState: Partial<NewVehicleListing> = {
    // Basic Info
    countryId: "",
    listingType: "",
    condition: undefined,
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
    // Location
    locationIds: [],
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
    const [isSaving, setIsSaving] = useState(false);

    const [user] = useAuthState(auth);
    const router = useRouter();
    const { toast } = useToast();

    const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 6));
    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
    const goToStep = (step: number) => setCurrentStep(step);
    
    const updateListing = (data: Partial<NewVehicleListing>) => {
        setListing(prev => ({ ...prev, ...data }));
    };
    
    const saveListingAsDraft = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión para guardar.' });
            return;
        }
        setIsSaving(true);
        try {
            // Upload gallery images to Firebase Storage and get URLs
            const galleryUrls: Record<string, string> = {};
            if (listing.gallery) {
                for (const viewId in listing.gallery) {
                    const file = listing.gallery[viewId] as File;
                    if (file instanceof File) {
                        const storageRef = ref(storage, `vehicle-images/${user.uid}/${Date.now()}-${file.name}`);
                        const snapshot = await uploadBytes(storageRef, file);
                        galleryUrls[viewId] = await getDownloadURL(snapshot.ref);
                    } else if (typeof file === 'string') {
                         galleryUrls[viewId] = file;
                    }
                }
            }

            const finalListing: Omit<NewVehicleListing, 'id'> = {
                ...initialState,
                ...listing,
                gallery: galleryUrls,
                status: 'DRAFT',
                sellerId: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            } as Omit<NewVehicleListing, 'id'>;

            await addDoc(collection(db, "vehicles"), finalListing);

            toast({ title: 'Borrador Guardado', description: 'Tu anuncio ha sido guardado como borrador.' });
            resetWizard();
            router.push('/dashboard/vehicles');
        } catch (error) {
            console.error("Error saving draft:", error);
            toast({ variant: 'destructive', title: 'Error al Guardar', description: 'No se pudo guardar el borrador.' });
        } finally {
            setIsSaving(false);
        }
    };


    const resetWizard = () => {
        setCurrentStep(1);
        setListing(initialState);
        setShowAutocomplete(false);
    };

    return (
        <VehicleWizardContext.Provider value={{ currentStep, listing, showAutocomplete, isSaving, setShowAutocomplete, nextStep, prevStep, goToStep, updateListing, saveListingAsDraft, resetWizard }}>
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
