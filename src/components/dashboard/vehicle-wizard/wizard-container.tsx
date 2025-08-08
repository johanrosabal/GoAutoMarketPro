
"use client";

import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Step1BasicInfo } from "./step-1-basic-info";
import { Step2Features } from "./step-2-features";
import { Step3Gallery } from "./step-3-gallery";
import { Step4Upgrades } from "./step-4-upgrades";

const steps = [
    { id: 1, title: "Información Básica", description: "Completa los detalles principales de tu vehículo.", component: Step1BasicInfo },
    { id: 2, title: "Características", description: "Añade las características y especificaciones.", component: Step2Features },
    { id: 3, title: "Galería de Imágenes", description: "Sube las fotos requeridas para tu anuncio.", component: Step3Gallery },
    { id: 4, title: "Plan y Mejoras", description: "Elige un plan de suscripción y etiquetas especiales.", component: Step4Upgrades },
    // { id: 5, title: "Resumen", description: "Revisa tu anuncio antes de proceder al pago.", component: Step5Summary },
];

export function WizardContainer() {
    const { currentStep } = useVehicleWizard();
    const activeStepConfig = steps.find(s => s.id === currentStep);
    
    // Fallback to the first step if the current step is not found
    const ActiveStepComponent = activeStepConfig?.component || Step1BasicInfo;

    return (
        <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold font-headline mb-2">Publicar un Nuevo Vehículo</h1>
            <p className="text-muted-foreground mb-8">Sigue los pasos para crear tu anuncio.</p>

            <div className="flex gap-8 items-start">
                <div className="w-1/3 sticky top-24">
                   <ol className="space-y-4">
                       {steps.map(step => (
                           <li key={step.id} className="flex items-center gap-4">
                               <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold ${currentStep >= step.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                                   {step.id}
                               </div>
                               <div>
                                   <h3 className={`font-semibold ${currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'}`}>{step.title}</h3>
                               </div>
                           </li>
                       ))}
                   </ol>
                </div>
                <div className="w-2/3">
                    <Card>
                        <CardHeader>
                            <CardTitle>{activeStepConfig?.title || `Paso ${currentStep}`}</CardTitle>
                            <CardDescription>{activeStepConfig?.description || "Completa la información para este paso."}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ActiveStepComponent />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
