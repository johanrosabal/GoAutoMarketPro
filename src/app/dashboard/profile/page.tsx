
"use client";

import * as React from "react";
import { useEffect, useState, useRef, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { auth, db, storage } from "@/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, setDoc, collection, onSnapshot, query, where } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Camera, Edit, User, Mail, Shield, PlusCircle, Trash2, Smartphone, Star, MessageSquare, MapPin, LocateFixed } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Country } from "@/lib/types";

interface Location {
  id: string;
  name: string;
  level: number;
  levelName: string;
  parentId?: string | null;
  countryId: string;
}

const phoneSchema = z.object({
  number: z.string().min(1, "El número es requerido."),
  isPrimary: z.boolean().default(false),
  isWhatsApp: z.boolean().default(false),
});

const profileFormSchema = z.object({
  fullName: z.string().min(1, "El nombre completo es requerido."),
  nickname: z.string().optional(),
  useNicknamePublicly: z.boolean().default(false),
  role: z.enum(["BUYER", "SELLER", "AGENCY", "PROVIDER", "ADMIN"]),
  phoneNumbers: z.array(phoneSchema).optional(),
  countryId: z.string().optional(),
  locationIds: z.array(z.string()).optional(),
  locationDetails: z.string().optional(),
  geolocation: z.object({
    latitude: z.coerce.number({invalid_type_error: "Latitud inválida."}),
    longitude: z.coerce.number({invalid_type_error: "Longitud inválida."}),
  }).optional(),
  showGeolocation: z.boolean().default(false).optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;
type PhoneNumber = z.infer<typeof phoneSchema>;

interface UserProfile {
  uid: string;
  fullName: string;
  nickname?: string;
  useNicknamePublicly?: boolean;
  email: string;
  role: string;
  photoURL?: string | null;
  phoneNumbers?: PhoneNumber[];
  countryId?: string;
  locationIds?: string[];
  locationDetails?: string;
  geolocation?: { latitude: number; longitude: number };
  showGeolocation?: boolean;
}

export default function ProfilePage() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Location state
  const [countries, setCountries] = useState<Country[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      nickname: "",
      useNicknamePublicly: false,
      role: "BUYER",
      phoneNumbers: [],
      countryId: "",
      locationIds: [],
      locationDetails: "",
      geolocation: undefined,
      showGeolocation: false,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "phoneNumbers",
  });
  
  const selectedCountryId = form.watch("countryId");
  const selectedLocationIds = form.watch("locationIds");
  const capturedGeolocation = form.watch("geolocation");

  // Fetch initial data
  useEffect(() => {
    const unsubCountries = onSnapshot(collection(db, "countries"), (snapshot) => {
        setCountries(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country)).filter(c => !c.disabled));
    });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const profileData = userDoc.data() as Omit<UserProfile, 'uid'>;
          const fullProfile = { ...profileData, uid: currentUser.uid };
          setUserProfile(fullProfile);
          form.reset({
            fullName: fullProfile.fullName,
            nickname: fullProfile.nickname || "",
            useNicknamePublicly: fullProfile.useNicknamePublicly || false,
            role: fullProfile.role as ProfileFormValues["role"],
            phoneNumbers: fullProfile.phoneNumbers || [],
            countryId: fullProfile.countryId || "",
            locationIds: fullProfile.locationIds || [],
            locationDetails: fullProfile.locationDetails || "",
            geolocation: fullProfile.geolocation,
            showGeolocation: fullProfile.showGeolocation || false,
          });
          if(fullProfile.photoURL) {
            setImagePreviewUrl(fullProfile.photoURL);
          }
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => {
        unsubscribe();
        unsubCountries();
    };
  }, [form]);
  
  // Fetch locations when country changes
  useEffect(() => {
    if (!selectedCountryId) {
        setLocations([]);
        return;
    }
    setLoadingLocations(true);
    const q = query(collection(db, "locations"), where("countryId", "==", selectedCountryId));
    const unsubLocations = onSnapshot(q, (snapshot) => {
        const fetchedLocations = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Location));
        setLocations(fetchedLocations);
        setLoadingLocations(false);
    });
    return () => unsubLocations();
  }, [selectedCountryId]);


  const locationHierarchy = useMemo(() => {
    const hierarchy = new Map<string | null, Location[]>();
    locations.forEach(loc => {
        const parentId = loc.parentId || null;
        if (!hierarchy.has(parentId)) {
            hierarchy.set(parentId, []);
        }
        hierarchy.get(parentId)?.push(loc);
    });
    hierarchy.forEach((value) => value.sort((a, b) => a.name.localeCompare(b.name)));
    return hierarchy;
  }, [locations]);
  
  const locationsMap = useMemo(() => new Map(locations.map(l => [l.id, l])), [locations]);


  const displayName = userProfile?.useNicknamePublicly ? userProfile.nickname : userProfile?.fullName;
  const initials = displayName?.split(' ').map(n => n[0]).join('') || "";

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  };
  
  const handlePrimaryChange = (indexToUpdate: number) => {
    const currentValues = form.getValues('phoneNumbers') || [];
    const updatedValues = currentValues.map((phone, index) => ({
      ...phone,
      isPrimary: index === indexToUpdate,
    }));
    form.setValue('phoneNumbers', updatedValues, { shouldDirty: true, shouldValidate: true });
  }

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
        toast({ variant: "destructive", title: "Navegador no compatible", description: "Tu navegador no soporta la geolocalización." });
        return;
    }
    setIsFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            form.setValue('geolocation', { latitude, longitude }, { shouldDirty: true });
            setIsFetchingLocation(false);
            toast({ title: "Ubicación Obtenida", description: "Se han capturado tus coordenadas actuales." });
        },
        (error) => {
            setIsFetchingLocation(false);
            toast({ variant: "destructive", title: "Error de Ubicación", description: "No se pudo obtener tu ubicación. Asegúrate de haber concedido los permisos." });
            console.error("Error getting location:", error);
        }
    );
  };
  
  const renderLocationSelectors = () => {
    const selectors = [];
    let parentId: string | null = null;
    for (let i = 0; i < 6; i++) {
        const levelLocations = locationHierarchy.get(parentId);
        if (!levelLocations || levelLocations.length === 0) break;
        const levelName = levelLocations[0].levelName || `Nivel ${levelLocations[0].level}`;
        selectors.push(
            <FormField
                key={`level-${i}`}
                control={form.control}
                name={`locationIds.${i}`}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{levelName}</FormLabel>
                            <Combobox
                            options={levelLocations.map(l => ({ value: l.id, label: l.name }))}
                            value={field.value}
                            onChange={(value) => {
                                const newLocationIds = [...(selectedLocationIds || []).slice(0, i), value];
                                form.setValue("locationIds", newLocationIds, {shouldValidate: true, shouldDirty: true });
                            }}
                            placeholder={`Selecciona un(a) ${levelName.toLowerCase()}...`}
                            searchPlaceholder="Buscar..."
                            emptyMessage="No se encontró."
                        />
                        <FormMessage />
                    </FormItem>
                )}
            />
        );
        parentId = selectedLocationIds ? selectedLocationIds[i] : null;
        if (!parentId) break;
    }
    return selectors;
  };

  async function onSubmit(data: ProfileFormValues) {
    if (!user || !userProfile) return;

    let photoURL = userProfile.photoURL;

    try {
      if (profileImageFile) {
        const storageRef = ref(storage, `profile-pictures/${user.uid}`);
        await uploadBytes(storageRef, profileImageFile);
        photoURL = await getDownloadURL(storageRef);
      }

      const userDocRef = doc(db, "users", user.uid);
      const updatedProfileData: UserProfile = {
        fullName: data.fullName,
        nickname: data.nickname,
        useNicknamePublicly: data.useNicknamePublicly,
        role: data.role,
        phoneNumbers: data.phoneNumbers,
        photoURL: photoURL || null,
        email: userProfile.email,
        uid: userProfile.uid,
        countryId: data.countryId,
        locationIds: data.locationIds,
        locationDetails: data.locationDetails,
        geolocation: data.geolocation,
        showGeolocation: data.showGeolocation,
      };

      await setDoc(userDocRef, updatedProfileData, { merge: true });

      setUserProfile(updatedProfileData);

      toast({ title: "Perfil Actualizado", description: "Tu perfil ha sido actualizado exitosamente." });
      setIsEditing(false);
      setProfileImageFile(null);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({ variant: "destructive", title: "Actualización Fallida", description: "No se pudo actualizar tu perfil. Por favor, inténtalo de nuevo." });
    }
  }


  const handleCancel = () => {
    setIsEditing(false);
    if(userProfile){
        form.reset({ 
            fullName: userProfile.fullName, 
            nickname: userProfile.nickname || "",
            useNicknamePublicly: userProfile.useNicknamePublicly || false,
            role: userProfile.role as ProfileFormValues["role"],
            phoneNumbers: userProfile.phoneNumbers || [],
            countryId: userProfile.countryId || "",
            locationIds: userProfile.locationIds || [],
            locationDetails: userProfile.locationDetails || "",
            geolocation: userProfile.geolocation,
            showGeolocation: userProfile.showGeolocation || false,
        });
        setImagePreviewUrl(userProfile.photoURL || null);
    }
    setProfileImageFile(null);
  }

  const capitalize = (s: string) => {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace('_', ' ');
  }

  const formatPhoneNumber = (value: string) => {
    if (!value) return value;
    const phoneNumber = value.replace(/[^\d]/g, "");
    const countryCode = phoneNumber.slice(0, 3);
    const middle = phoneNumber.slice(3, 7);
    const last = phoneNumber.slice(7, 11);
    const extension = phoneNumber.slice(11, 14);

    if (phoneNumber.length > 11) {
      return `(${countryCode}) ${middle}-${last}-${extension}`;
    }
    if (phoneNumber.length > 7) {
      return `(${countryCode}) ${middle}-${last}`;
    }
    if (phoneNumber.length > 3) {
      return `(${countryCode}) ${middle}`;
    }
    if (phoneNumber.length > 0) {
      return `(${countryCode}`;
    }
    return "";
  };


  return (
    <div id="profile-page" className="space-y-8">
      <div id="profile-header">
        <h1 className="text-3xl font-bold font-headline">Mi Perfil</h1>
        <p className="text-muted-foreground">
          Ve y gestiona los detalles de tu cuenta.
        </p>
      </div>

      {loading ? (
        <Card id="profile-loading-skeleton">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-24 w-24 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
            <div className="mt-6 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      ) : userProfile ? (
        <Form {...form}>
          <form id="profile-form" onSubmit={form.handleSubmit(onSubmit)}>
            <Card id="profile-card">
              <CardContent className="p-6">
                <div className="grid md:grid-cols-3 gap-8">
                  <div id="profile-sidebar" className="md:col-span-1 flex flex-col items-center text-center">
                    <div className="relative">
                      <Avatar className="h-32 w-32 mb-4" id="profile-avatar">
                        <AvatarImage src={imagePreviewUrl || `https://placehold.co/128x128.png`} data-ai-hint="person avatar" />
                        <AvatarFallback className="text-4xl">{initials}</AvatarFallback>
                      </Avatar>
                      {isEditing && (
                        <>
                          <Button
                            id="change-photo-button"
                            type="button"
                            variant="outline"
                            size="icon"
                            className="absolute bottom-2 right-2 rounded-full bg-background"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Camera className="h-5 w-5" />
                            <span className="sr-only">Cambiar foto</span>
                          </Button>
                          <Input
                            id="upload-photo-input"
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                          />
                        </>
                      )}
                    </div>
                    
                    <h1 id="profile-full-name-display" className="text-2xl font-bold">{displayName}</h1>
                    {userProfile.useNicknamePublicly ? <p id="profile-full-name-private-display" className="text-sm text-muted-foreground">{userProfile.fullName}</p> : userProfile.nickname && <p id="profile-nickname-display" className="text-lg text-muted-foreground">@{userProfile.nickname}</p>}
                    <p id="profile-email-display-static" className="text-sm text-muted-foreground">{userProfile.email}</p>
                    <div id="profile-role-display-badge" className="mt-2 text-sm text-muted-foreground capitalize bg-accent px-3 py-1 rounded-full">{capitalize(userProfile.role)}</div>
                  </div>

                  <div id="profile-main-content" className="md:col-span-2 space-y-6 pt-2">
                     {isEditing ? (
                      <Card id="edit-information-card">
                        <CardHeader>
                            <CardTitle>Editar Información</CardTitle>
                            <CardDescription>Actualiza los detalles de tu perfil a continuación.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="fullName"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel htmlFor="fullName-input">Nombre Completo</FormLabel>
                                    <FormControl>
                                        <Input id="fullName-input" placeholder="John Doe" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="nickname"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel htmlFor="nickname-input">Apodo</FormLabel>
                                    <FormControl>
                                        <Input id="nickname-input" placeholder="Johnny" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="useNicknamePublicly"
                                render={({ field }) => (
                                    <FormItem id="use-nickname-switch-item" className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div className="space-y-0.5">
                                            <FormLabel htmlFor="use-nickname-switch">Usar Apodo Públicamente</FormLabel>
                                            <p className="text-xs text-muted-foreground">
                                                Muestra tu apodo en lugar de tu nombre completo en la aplicación.
                                            </p>
                                        </div>
                                        <FormControl>
                                            <Switch
                                            id="use-nickname-switch"
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                            {userProfile.role === 'ADMIN' && (
                              <FormField
                                  control={form.control}
                                  name="role"
                                  render={({ field }) => (
                                      <FormItem>
                                          <FormLabel htmlFor="role-select">Rol</FormLabel>
                                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                                          <FormControl>
                                              <SelectTrigger id="role-select">
                                              <SelectValue placeholder="Selecciona tu rol" />
                                              </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                              <SelectItem value="BUYER">Comprador</SelectItem>
                                              <SelectItem value="SELLER">Vendedor</SelectItem>
                                              <SelectItem value="AGENCY">Agencia</SelectItem>
                                              <SelectItem value="PROVIDER">Proveedor de Servicios</SelectItem>
                                              <SelectItem value="ADMIN">Administrador</SelectItem>
                                          </SelectContent>
                                          </Select>
                                          <FormMessage />
                                      </FormItem>
                                  )}
                              />
                            )}
                            <Separator />
                            <div id="phone-numbers-section">
                               <FormLabel>Números de Teléfono</FormLabel>
                               <div className="space-y-4 pt-2">
                               {fields.map((field, index) => (
                                    <div key={field.id} id={`phone-number-item-${index}`} className="flex items-end gap-2 p-3 border rounded-lg">
                                        <div className="flex-grow space-y-2">
                                            <FormField
                                                control={form.control}
                                                name={`phoneNumbers.${index}.number`}
                                                render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel htmlFor={`phone-number-input-${index}`} className="sr-only">Número de Teléfono</FormLabel>
                                                    <FormControl>
                                                        <Input 
                                                            id={`phone-number-input-${index}`}
                                                            placeholder="(506) 8888-8888" 
                                                            {...field}
                                                            onChange={(e) => field.onChange(formatPhoneNumber(e.target.value))}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                                )}
                                            />
                                            <div className="flex items-center gap-6">
                                                <FormField
                                                    control={form.control}
                                                    name={`phoneNumbers.${index}.isPrimary`}
                                                    render={({ field }) => (
                                                    <FormItem className="flex items-center gap-2 space-y-0">
                                                        <FormControl>
                                                           <Switch id={`is-primary-switch-${index}`} checked={field.value} onCheckedChange={() => handlePrimaryChange(index)} />
                                                        </FormControl>
                                                        <FormLabel htmlFor={`is-primary-switch-${index}`} className="text-xs">Principal</FormLabel>
                                                    </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={form.control}
                                                    name={`phoneNumbers.${index}.isWhatsApp`}
                                                    render={({ field }) => (
                                                    <FormItem className="flex items-center gap-2 space-y-0">
                                                        <FormControl>
                                                            <Switch id={`is-whatsapp-switch-${index}`} checked={field.value} onCheckedChange={field.onChange}/>
                                                        </FormControl>
                                                        <FormLabel htmlFor={`is-whatsapp-switch-${index}`} className="text-xs">WhatsApp</FormLabel>
                                                    </FormItem>
                                                    )}
                                                />
                                            </div>
                                        </div>
                                        <Button id={`remove-phone-button-${index}`} type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                id="add-phone-button"
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => append({ number: "", isPrimary: fields.length === 0, isWhatsApp: false })}
                                >
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Añadir Teléfono
                                </Button>
                               </div>
                            </div>
                             <Separator />
                            <div className="space-y-4">
                                <FormLabel>Ubicación</FormLabel>
                                <FormField
                                    control={form.control}
                                    name="countryId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>País</FormLabel>
                                            <Combobox
                                                options={countries.map(c => ({ value: c.id, label: c.commonName }))}
                                                value={field.value}
                                                onChange={(value) => {
                                                    field.onChange(value);
                                                    form.setValue("locationIds", []);
                                                }}
                                                placeholder="Selecciona un país..."
                                                searchPlaceholder="Buscar país..."
                                                emptyMessage="No se encontró el país."
                                            />
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {loadingLocations ? <Skeleton className="h-10 w-full" /> : renderLocationSelectors()}
                                <FormField
                                    control={form.control}
                                    name="locationDetails"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Más Detalles de Ubicación (Opcional)</FormLabel>
                                            <FormControl>
                                                <Textarea {...field} placeholder="Proporciona señas, puntos de referencia, etc." />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div className="pt-2 space-y-4">
                                  <FormField
                                    control={form.control}
                                    name="showGeolocation"
                                    render={({ field }) => (
                                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div className="space-y-0.5">
                                          <FormLabel>Mostrar ubicación exacta en el mapa</FormLabel>
                                          <FormDescription>
                                            Permite que otros vean tu ubicación precisa en un mapa.
                                          </FormDescription>
                                        </div>
                                        <FormControl>
                                          <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                          />
                                        </FormControl>
                                      </FormItem>
                                    )}
                                  />
                                  <Button type="button" variant="outline" onClick={handleGetCurrentLocation} disabled={isFetchingLocation}>
                                    <LocateFixed className="mr-2 h-4 w-4"/> {isFetchingLocation ? 'Obteniendo...' : 'Obtener Ubicación Actual'}
                                  </Button>
                                  <div className="grid grid-cols-2 gap-4">
                                     <FormField
                                        control={form.control}
                                        name="geolocation.latitude"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Latitud</FormLabel>
                                                <FormControl><Input type="number" step="any" {...field} value={field.value ?? ''} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                     />
                                     <FormField
                                        control={form.control}
                                        name="geolocation.longitude"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Longitud</FormLabel>
                                                <FormControl><Input type="number" step="any" {...field} value={field.value ?? ''} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                     />
                                  </div>
                                </div>
                            </div>
                        </CardContent>
                      </Card>
                    ): (
                        <>
                            <Card id="account-details-card">
                            <CardHeader>
                                <CardTitle>Detalles de la Cuenta</CardTitle>
                                <CardDescription>Tu información personal y de rol.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <Mail className="w-5 h-5 text-muted-foreground" />
                                    <div className="flex-1">
                                        <p className="text-sm text-muted-foreground">Correo Electrónico</p>
                                        <p id="account-details-email" className="font-medium">{userProfile.email}</p>
                                    </div>
                                </div>
                            </CardContent>
                            </Card>
                            <Card id="contact-information-card">
                                <CardHeader>
                                    <CardTitle>Información de Contacto</CardTitle>
                                    <CardDescription>Tus números de teléfono para comunicación.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {userProfile.phoneNumbers && userProfile.phoneNumbers.length > 0 ? (
                                        <div className="space-y-4">
                                            {userProfile.phoneNumbers.map((phone, index) => (
                                                <div key={index} id={`phone-display-item-${index}`} className="flex items-center gap-4">
                                                    <Smartphone className="w-5 h-5 text-muted-foreground" />
                                                    <div className="flex-1">
                                                        <p className="font-medium">{phone.number}</p>
                                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                            {phone.isPrimary && <span className="flex items-center gap-1"><Star className="w-3 h-3 text-primary"/> Principal</span>}
                                                            {phone.isWhatsApp && <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3 text-green-500"/> WhatsApp</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p id="no-phone-numbers-message" className="text-sm text-muted-foreground">Aún no se han añadido números de teléfono.</p>
                                    )}
                                </CardContent>
                            </Card>
                            <Card id="location-information-card">
                                <CardHeader>
                                    <CardTitle>Ubicación</CardTitle>
                                    <CardDescription>Tu ubicación registrada.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {(userProfile.locationIds && userProfile.locationIds.length > 0) || userProfile.locationDetails ? (
                                        <div className="space-y-4">
                                            <div className="space-y-2 text-sm">
                                                <div className="grid grid-cols-[100px,1fr] gap-x-2 gap-y-1">
                                                {(userProfile.locationIds || []).map(id => {
                                                    const location = locationsMap.get(id);
                                                    if (!location) return null;
                                                    return (
                                                        <React.Fragment key={id}>
                                                            <p className="font-medium text-muted-foreground">{location.levelName}:</p>
                                                            <p>{location.name}</p>
                                                        </React.Fragment>
                                                    );
                                                })}
                                                </div>
                                            </div>
                                            {userProfile.locationDetails && (
                                                <div className="pt-2">
                                                    <p className="font-medium text-muted-foreground">Detalles Adicionales:</p>
                                                    <p className="text-sm text-muted-foreground">{userProfile.locationDetails}</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                         <p className="text-sm text-muted-foreground">No has establecido una ubicación.</p>
                                    )}
                                    {userProfile.geolocation && userProfile.showGeolocation && (
                                        <div className="flex gap-2 pt-4">
                                            <Button size="sm" variant="outline" asChild><a href={`https://www.google.com/maps/search/?api=1&query=${userProfile.geolocation.latitude},${userProfile.geolocation.longitude}`} target="_blank" rel="noopener noreferrer">Google Maps</a></Button>
                                            <Button size="sm" variant="outline" asChild><a href={`https://waze.com/ul?ll=${userProfile.geolocation.latitude},${userProfile.geolocation.longitude}&navigate=yes`} target="_blank" rel="noopener noreferrer">Waze</a></Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </>
                    )}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t justify-end p-6 gap-2">
                 {isEditing ? (
                  <>
                    <Button id="cancel-edit-button" type="button" variant="outline" onClick={handleCancel}>Cancelar</Button>
                    <Button id="save-changes-button" type="submit" disabled={form.formState.isSubmitting}>Guardar Cambios</Button>
                  </>
                ) : (
                  <Button id="edit-profile-button" type="button" onClick={() => setIsEditing(true)}>
                    <Edit className="mr-2 h-4 w-4" /> Editar Perfil
                  </Button>
                )}
              </CardFooter>
            </Card>
          </form>
        </Form>
      ) : (
         <Card id="profile-error-card">
            <CardHeader>
              <CardTitle>Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>No se pudo cargar el perfil de usuario. Por favor, intenta iniciar sesión de nuevo.</p>
            </CardContent>
         </Card>
      )}
    </div>
  );
}
