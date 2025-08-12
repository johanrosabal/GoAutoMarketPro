
"use client";

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { addDoc, collection, doc, getDoc, serverTimestamp, updateDoc, query, where, orderBy, limit } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from '@/lib/firebase';
import type { NewVehicleListing, ExchangeRate } from '@/lib/types';
import { useToast } from './use-toast';

interface VehicleWizardContextType {
    currentStep: number;
    listing: Partial<NewVehicleListing>;
    exchangeRate: ExchangeRate | null;
    showAutocomplete: boolean;
    isSaving: boolean;
    isEditing: boolean;
    isLoading: boolean;
    setShowAutocomplete: Dispatch<SetStateAction<boolean>>;
    nextStep: () => void;
    prevStep: () => void;
    goToStep: (step: number) => void;
    updateListing: (data: Partial<NewVehicleListing>) => void;
    saveListing: (finalData: Partial<NewVehicleListing>) => Promise<void>;
    resetWizard: () => void;
    cancelEditing: () => void;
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
    const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null);
    const [showAutocomplete, setShowAutocomplete] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const [user] = useAuthState(auth);
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const fetchExchangeRate = useCallback(async (countryId: string) => {
        if (!countryId) {
            setExchangeRate(null);
            return;
        }
        try {
            const exchangeQuery = query(collection(db, "exchangeRates"), where("countryId", "==", countryId), where("disabled", "!=", true), orderBy("date", "desc"), limit(1));
            const snap = await getDoc(exchangeQuery as any); // Workaround for issue with getDocs in some environments
            if (!snap.empty) {
                const rateData = snap.docs[0].data() as ExchangeRate;
                setExchangeRate({ ...rateData, id: snap.docs[0].id });
            } else {
                setExchangeRate(null);
            }
        } catch(e) {
            // Fallback for environments where getDoc on query fails
            const snap = await getDocs(query(collection(db, "exchangeRates"), where("countryId", "==", countryId), where("disabled", "!=", true), orderBy("date", "desc"), limit(1)));
            if (!snap.empty) {
                 const rateData = snap.docs[0].data() as ExchangeRate;
                 setExchangeRate({ ...rateData, id: snap.docs[0].id });
            } else {
                 setExchangeRate(null);
            }
        }
    }, []);
    
    useEffect(() => {
        const vehicleId = searchParams.get('id');
        if (vehicleId) {
            setIsLoading(true);
            setIsEditing(true);
            const fetchVehicle = async () => {
                try {
                    const docRef = doc(db, "vehicles", vehicleId);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const vehicleData = docSnap.data() as NewVehicleListing;
                        setListing({ ...vehicleData, id: docSnap.id });
                        if (vehicleData.countryId) {
                           await fetchExchangeRate(vehicleData.countryId);
                        }
                    } else {
                        toast({ variant: 'destructive', title: 'Error', description: 'No se encontró el vehículo para editar.' });
                        router.push('/dashboard/vehicles');
                    }
                } catch (error) {
                     console.error("Error fetching vehicle for edit:", error);
                     toast({ variant: 'destructive', title: 'Error', description: 'No se pudo cargar el vehículo para editar.' });
                     router.push('/dashboard/vehicles');
                } finally {
                    setIsLoading(false);
                }
            };
            fetchVehicle();
        } else {
            setIsEditing(false);
            setListing(initialState);
            setCurrentStep(1); // Reset to first step for new vehicle
            setIsLoading(false);
        }
    }, [searchParams, router, toast, fetchExchangeRate]);
    
    useEffect(() => {
        if(listing.countryId) {
            fetchExchangeRate(listing.countryId);
        }
    }, [listing.countryId, fetchExchangeRate]);

    const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 6));
    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
    const goToStep = (step: number) => {
        if(isEditing) {
            setCurrentStep(step);
        }
    }
    
    const updateListing = (data: Partial<NewVehicleListing>) => {
        setListing(prev => ({ ...prev, ...data }));
    };
    
    const saveListing = async (finalData: Partial<NewVehicleListing>) => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión para guardar.' });
            return;
        }
        setIsSaving(true);
        try {
            const galleryUrls: Record<string, string> = {};
            if (finalData.gallery) {
                for (const viewId in finalData.gallery) {
                    const file = finalData.gallery[viewId] as File | string;
                    if (file instanceof File) {
                        const storageRef = ref(storage, `vehicle-images/${user.uid}/${Date.now()}-${file.name}`);
                        const snapshot = await uploadBytes(storageRef, file);
                        galleryUrls[viewId] = await getDownloadURL(snapshot.ref);
                    } else if (typeof file === 'string') {
                         galleryUrls[viewId] = file;
                    }
                }
            }
            
            const numericPrice = Number(String(finalData.price).replace(/,/g, ''));

            const listingDataWithUrls = {
                ...finalData,
                price: numericPrice,
                gallery: galleryUrls,
                sellerId: user.uid,
                updatedAt: serverTimestamp(),
            };
            
            delete (listingDataWithUrls as any).id;
            delete (listingDataWithUrls as any).createdAt;


            if (isEditing && listing.id) {
                const docRef = doc(db, 'vehicles', listing.id);
                await updateDoc(docRef, listingDataWithUrls);
                 toast({ title: 'Anuncio Actualizado', description: 'Tu anuncio ha sido actualizado correctamente.' });
            } else {
                 const docData = {
                    ...listing,
                    ...listingDataWithUrls,
                    status: 'DRAFT',
                    createdAt: serverTimestamp(),
                 }
                await addDoc(collection(db, "vehicles"), docData);
                toast({ title: 'Borrador Guardado', description: 'Tu anuncio ha sido guardado como borrador.' });
            }

            resetWizard();
            router.push('/dashboard/vehicles');
        } catch (error) {
            console.error("Error saving listing:", error);
            toast({ variant: 'destructive', title: 'Error al Guardar', description: 'No se pudo guardar el anuncio.' });
        } finally {
            setIsSaving(false);
        }
    };


    const resetWizard = () => {
        setCurrentStep(1);
        setListing(initialState);
        setShowAutocomplete(false);
        setIsEditing(false);
        setIsLoading(false);
        setExchangeRate(null);
    };

    const cancelEditing = () => {
        resetWizard();
        router.push('/dashboard/vehicles');
    }

    return (
        <VehicleWizardContext.Provider value={{ currentStep, listing, exchangeRate, showAutocomplete, isSaving, isEditing, isLoading, setShowAutocomplete, nextStep, prevStep, goToStep, updateListing, saveListing, resetWizard, cancelEditing }}>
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
