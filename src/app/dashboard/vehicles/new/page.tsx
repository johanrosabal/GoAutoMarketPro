
"use client";

import { VehicleWizardProvider } from "@/hooks/use-vehicle-wizard";
import { WizardContainer } from "@/components/dashboard/vehicle-wizard/wizard-container";

export default function NewVehiclePage() {
    return (
        <VehicleWizardProvider>
            <WizardContainer />
        </VehicleWizardProvider>
    );
}
