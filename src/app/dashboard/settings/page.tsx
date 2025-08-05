
"use client";

import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { db, storage } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { UploadCloud, Save } from "lucide-react";
import Image from "next/image";

const settingsFormSchema = z.object({
  siteName: z.string().min(1, "El nombre del sitio es requerido."),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

interface SiteSettings {
  siteName: string;
  logoUrl?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      siteName: "",
    },
  });

  useEffect(() => {
    async function fetchSettings() {
      setLoading(true);
      const settingsDocRef = doc(db, "settings", "site_config");
      try {
        const docSnap = await getDoc(settingsDocRef);
        if (docSnap.exists()) {
          const settingsData = docSnap.data() as SiteSettings;
          setSettings(settingsData);
          form.reset({ siteName: settingsData.siteName });
          if (settingsData.logoUrl) {
            setLogoPreviewUrl(settingsData.logoUrl);
          }
        } else {
            // Set default initial values if no settings found
            form.reset({ siteName: "Go AutoMarket Pro" });
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo obtener la configuración del sitio." });
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, [form, toast]);


  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLogoFile(file);
      setLogoPreviewUrl(URL.createObjectURL(file));
    }
  };

  async function onSubmit(data: SettingsFormValues) {
    const settingsDocRef = doc(db, "settings", "site_config");
    let logoUrl = settings?.logoUrl;

    try {
      if (logoFile) {
        const storageRef = ref(storage, "site/logo");
        await uploadBytes(storageRef, logoFile);
        logoUrl = await getDownloadURL(storageRef);
        setLogoPreviewUrl(logoUrl); 
      }

      const updatedSettings = {
        siteName: data.siteName,
        logoUrl: logoUrl || "",
      };

      await setDoc(settingsDocRef, updatedSettings);
      setSettings(updatedSettings);

      toast({ title: "Configuración Guardada", description: "La configuración de tu sitio ha sido actualizada." });
      setLogoFile(null);
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({ variant: "destructive", title: "Guardado Fallido", description: "No se pudo guardar la configuración." });
    }
  }
  
  if (loading) {
      return (
          <div className="space-y-8">
              <Skeleton className="h-10 w-1/3" />
              <Skeleton className="h-8 w-2/3" />
              <Card>
                  <CardHeader>
                      <Skeleton className="h-8 w-1/4" />
                      <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-24 w-full" />
                  </CardContent>
                  <CardFooter>
                      <Skeleton className="h-10 w-24" />
                  </CardFooter>
              </Card>
          </div>
      )
  }

  return (
    <div id="settings-page" className="space-y-8">
      <div id="settings-header">
        <h1 className="text-3xl font-bold font-headline">Configuración</h1>
        <p className="text-muted-foreground">
          Gestiona la configuración de tu cuenta y aplicación.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card id="general-settings-card">
            <CardHeader>
              <CardTitle>Configuración General</CardTitle>
              <CardDescription>
                Actualiza el nombre y el logo de tu sitio.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="siteName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor="siteName-input">Nombre del Sitio</FormLabel>
                    <FormControl>
                      <Input id="siteName-input" placeholder="Tu sitio increíble" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormItem>
                <FormLabel htmlFor="logo-upload-button">Logo del Sitio</FormLabel>
                <div className="flex items-center gap-6">
                    <div className="shrink-0">
                        <Image
                            src={logoPreviewUrl || "https://placehold.co/128x128.png"}
                            alt="Vista previa del logo del sitio"
                            width={128}
                            height={128}
                            className="h-32 w-32 rounded-lg object-contain border"
                            data-ai-hint="site logo"
                        />
                    </div>
                    <div className="flex-grow">
                        <Input
                            id="logo-upload-input"
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleLogoChange}
                        />
                        <Button
                            id="logo-upload-button"
                            type="button"
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadCloud className="mr-2 h-4 w-4" />
                            {logoPreviewUrl ? "Cambiar Logo" : "Subir Logo"}
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                           Tamaño recomendado: 256x256px. Tamaño máximo de archivo: 2MB.
                        </p>
                    </div>
                </div>
              </FormItem>
            </CardContent>
            <CardFooter className="border-t pt-6">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                <Save className="mr-2 h-4 w-4" /> Guardar Cambios
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
