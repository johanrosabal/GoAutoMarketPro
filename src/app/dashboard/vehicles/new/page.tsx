
"use client";

import React from "react";
import { VehicleWizardProvider } from "@/hooks/use-vehicle-wizard";
import { WizardContainer } from "@/components/dashboard/vehicle-wizard/wizard-container";

export default function NewVehiclePage() {
    return (
        <React.Suspense fallback={<div>Cargando...</div>}>
            <VehicleWizardProvider>
                <WizardContainer />
            </VehicleWizardProvider>
        </React.Suspense>
    );
}
