
"use client";

import React from "react";
import { useSearchParams, useRouter } from 'next/navigation';
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Step1BasicInfo } from "./step-1-basic-info";
import { Step2GeneralFeatures } from "./step-2-general-features";
import { Step3AdditionalFeatures } from "./step-3-additional-features";
import { Step4Gallery } from "./step-4-gallery";
import { Step5Location } from "./step-5-location";
import { Step6Upgrades } from "./step-6-upgrades";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Check } from "lucide-react";

const steps = [
    { id: 1, title: "Información Básica", description: "Completa los detalles principales de tu vehículo.", component: Step1BasicInfo },
    { id: 2, title: "Características Generales", description: "Añade las características y especificaciones del vehículo.", component: Step2GeneralFeatures },
    { id: 3, title: "Características Adicionales", description: "Selecciona los extras y comodidades.", component: Step3AdditionalFeatures },
    { id: 4, title: "Galería de Imágenes", description: "Sube las fotos requeridas para tu anuncio.", component: Step4Gallery },
    { id: 5, title: "Información de Ubicación", description: "Especifica dónde se encuentra el vehículo.", component: Step5Location },
    { id: 6, title: "Plan y Mejoras", description: "Elige un plan de suscripción y etiquetas especiales.", component: Step6Upgrades },
];

const HorizontalStepper = ({ currentStep, isEditing, goToStep }: { currentStep: number, isEditing: boolean, goToStep: (step: number) => void }) => (
    <div className="flex items-start justify-between w-full px-4 md:hidden mb-8">
        {steps.map((step, index) => (
            <React.Fragment key={step.id}>
                <div
                    className={cn(
                        "flex flex-col items-center gap-2 text-center",
                        isEditing && "cursor-pointer"
                    )}
                    onClick={() => goToStep(step.id)}
                    style={{ flexBasis: `${100 / steps.length}%` }} // Distribute space evenly
                >
                    <div
                        className={cn(
                            "flex items-center justify-center w-8 h-8 rounded-full font-bold transition-colors duration-300",
                             currentStep > step.id ? 'bg-primary text-primary-foreground' : currentStep === step.id ? 'bg-primary text-primary-foreground ring-4 ring-primary/30' : 'bg-muted text-muted-foreground'
                        )}
                    >
                        {currentStep > step.id ? <Check className="h-5 w-5" /> : step.id}
                    </div>
                    <p className="sr-only">{step.title}</p>
                </div>
                {index < steps.length - 1 && (
                    <div className={cn(
                        "flex-1 h-0.5 mt-4", // Align with middle of circle
                        currentStep > step.id ? "bg-primary" : "bg-muted"
                    )} />
                )}
            </React.Fragment>
        ))}
    </div>
);


function WizardContainerInternal() {
    const { currentStep, setShowAutocomplete, isEditing, goToStep, isLoading, cancelEditing } = useVehicleWizard();
    const searchParams = useSearchParams();

    React.useEffect(() => {
        if (searchParams.get('autocomplete') === 'true') {
            setShowAutocomplete(true);
        } else {
            setShowAutocomplete(false);
        }
    }, [searchParams, setShowAutocomplete]);

    const activeStepConfig = steps.find(s => s.id === currentStep);
    
    // Fallback to the first step if the current step is not found
    const ActiveStepComponent = activeStepConfig?.component || Step1BasicInfo;
    const title = isEditing ? 'Editar Vehículo' : 'Publicar un Nuevo Vehículo';
    
    const WizardSkeleton = () => (
        <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="w-full md:w-1/3 md:sticky top-24">
                <ol className="space-y-4">
                    {steps.map(step => (
                        <li key={step.id} className="flex items-center gap-4 p-2 rounded-md">
                           <Skeleton className="h-8 w-8 rounded-full" />
                           <div className="space-y-1">
                               <Skeleton className="h-5 w-48" />
                           </div>
                        </li>
                    ))}
                </ol>
            </div>
            <div className="w-full md:w-2/3">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-7 w-1/2" />
                        <Skeleton className="h-4 w-3/4" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-40 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h1 className="text-3xl font-bold font-headline">{title}</h1>
                    <p className="text-muted-foreground mt-2 mb-8">Sigue los pasos para crear tu anuncio.</p>
                </div>
                {isEditing && (
                    <Button variant="outline" onClick={cancelEditing}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Cancelar y Volver a la Lista
                    </Button>
                )}
            </div>

            {isLoading ? <WizardSkeleton/> : (
                 <div className="flex flex-col items-start w-full">
                    {/* Horizontal Stepper for Mobile */}
                    <HorizontalStepper currentStep={currentStep} isEditing={isEditing} goToStep={goToStep} />

                    <div className="flex w-full flex-row gap-8 items-start">
                         {/* Vertical Stepper for Desktop */}
                        <div className="w-1/3 sticky top-24 hidden md:block">
                            <ol className="space-y-4">
                                {steps.map(step => (
                                    <li 
                                        key={step.id} 
                                        className={cn(
                                            "flex items-center gap-4 p-2 rounded-md",
                                            isEditing && "cursor-pointer hover:bg-muted"
                                        )}
                                        onClick={() => goToStep(step.id)}
                                    >
                                        <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold ${currentStep >= step.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                                            {currentStep > step.id ? <Check/> : step.id}
                                        </div>
                                        <div>
                                            <h3 className={`font-semibold ${currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'}`}>{step.title}</h3>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                        <div className="w-full md:w-2/3">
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
            )}
        </div>
    );
}

export function WizardContainer() {
    return (
        <React.Suspense fallback={<div>Cargando...</div>}>
            <WizardContainerInternal />
        </React.Suspense>
    )
}
