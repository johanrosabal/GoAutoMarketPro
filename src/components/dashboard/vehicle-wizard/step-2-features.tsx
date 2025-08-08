
"use client";

import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";

export function Step2Features() {
    const { listing, prevStep, nextStep, updateListing } = useVehicleWizard();

    const onNext = () => {
        // Here you would normally save the features data
        // updateListing({ generalFeatures: ..., additionalFeatureIds: ... });
        nextStep();
    }

    return (
        <div className="space-y-6">
            <p className="text-muted-foreground">
                Esta sección está en construcción. Aquí podrás seleccionar las características generales y adicionales de tu vehículo.
            </p>
            <div className="flex justify-between">
                <Button type="button" variant="outline" onClick={prevStep}>
                    Anterior: Información Básica
                </Button>
                <Button type="button" onClick={onNext}>
                    Siguiente: Galería
                </Button>
            </div>
        </div>
    );
}
