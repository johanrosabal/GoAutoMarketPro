
"use client";

import { useEffect, useMemo, useState, useRef, memo } from "react";
import Image from "next/image";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, UploadCloud, Replace, Ban, CheckCircle, Eye } from "lucide-react";
import { Separator } from "@/components/ui/separator";

// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  disabled?: boolean;
}

const vehicleTypeFormSchema = z.object({
  name: z.string().min(1, "Type name is required."),
  description: z.string().min(1, "Description is required."),
  image: z.any().optional(),
});

type VehicleTypeFormValues = z.infer<typeof vehicleTypeFormSchema>;

interface VehicleTypeFormProps {
    form: UseFormReturn<VehicleTypeFormValues>;
    onSubmit: (data: VehicleTypeFormValues) => void;
    setIsFormDialogOpen: (isOpen: boolean) => void;
    imagePreview: string | null;
    handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleRemoveImage: () => void;
    fileInputRef: React.RefObject<HTMLInputElement>;
}

const VehicleTypeForm = memo(({ form, onSubmit, setIsFormDialogOpen, imagePreview, handleFileChange, handleRemoveImage, fileInputRef }: VehicleTypeFormProps) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g., Sedan, SUV" /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea {...field} placeholder="A short description of the vehicle type." /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormItem>
                <FormLabel>Image</FormLabel>
                <FormControl>
                    <div>
                        <Input 
                            id="image-upload" 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*" 
                            onChange={handleFileChange} 
                        />
                        {imagePreview ? (
                            <div className="group relative w-48 h-48">
                                <Image
                                    src={imagePreview}
                                    alt="Image Preview"
                                    width={192}
                                    height={192}
                                    className="h-48 w-48 rounded-lg object-contain border"
                                />
                                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black bg-opacity-60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="outline"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <Replace className="h-5 w-5" />
                                        <span className="sr-only">Replace</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="destructive"
                                        onClick={handleRemoveImage}
                                    >
                                        <Trash2 className="h-5 w-5" />
                                        <span className="sr-only">Remove</span>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div
                                className="flex flex-col items-center justify-center w-48 h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                                    <p className="mb-2 text-sm text-muted-foreground">
                                        <span className="font-semibold">Click to upload</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">SVG, PNG, JPG or GIF</p>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                           Recommended size: 256x256px. Max 2MB.
                        </p>
                    </div>
                </FormControl>
                <FormMessage />
            </FormItem>
        </div>
        <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsFormDialogOpen(false)}>Cancel</Button>
            <Button type="submit">{form.formState.isDirty || imagePreview ? 'Save Changes' : 'Add Vehicle Type'}</Button>
        </DialogFooter>
      </form>
    </Form>
));
VehicleTypeForm.displayName = "VehicleTypeForm";


export default function VehicleTypesPage() {
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<VehicleType | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const form = useForm<VehicleTypeFormValues>({
    resolver: zodResolver(vehicleTypeFormSchema),
    defaultValues: { name: "", description: "" },
  });

  // Fetch vehicle types in real-time
  useEffect(() => {
    setLoading(true);
    const typesCollectionRef = collection(db, "vehicleTypes");
    const unsubscribe = onSnapshot(typesCollectionRef, (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching vehicle types:", error);
      toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch vehicle type data." });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  // Reset form and states when dialog closes or selection changes
  useEffect(() => {
    if (!isFormDialogOpen && !isDetailsDialogOpen) {
      setSelectedType(null);
    }

    if (isFormDialogOpen && selectedType) {
      form.reset({
        name: selectedType.name,
        description: selectedType.description,
      });
      setImagePreview(selectedType.imageUrl);
    } else if (!selectedType) {
      form.reset({ name: "", description: "" });
      setImagePreview(null);
      setImageFile(null);
    }
  }, [isFormDialogOpen, isDetailsDialogOpen, selectedType, form]);


  const filteredTypes = useMemo(() => {
    return vehicleTypes.filter(type => 
      type.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }, [vehicleTypes, nameFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      form.setValue("image", file, { shouldDirty: true });
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    form.setValue("image", null, { shouldDirty: true });
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }

  async function onSubmit(data: VehicleTypeFormValues) {
    const isEditing = !!selectedType;
    try {
      let imageUrl = selectedType?.imageUrl || "";
      
      if (form.formState.dirtyFields.image && !imageFile) {
        if(selectedType?.imageUrl) {
            const oldImageRef = ref(storage, selectedType.imageUrl);
            await deleteObject(oldImageRef).catch(err => console.error("Old image deletion failed, it might not exist", err));
        }
        imageUrl = "";
      }

      if (imageFile) {
        if (isEditing && selectedType?.imageUrl && selectedType.imageUrl.includes("firebasestorage")) {
             const oldImageRef = ref(storage, selectedType.imageUrl);
             await deleteObject(oldImageRef).catch(err => console.warn("Could not delete old image, it may not exist.", err));
        }
        const storageRef = ref(storage, `vehicle-type-images/${Date.now()}-${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(storageRef);
      }

      const typeData = {
        name: data.name,
        description: data.description,
        imageUrl: imageUrl,
        disabled: isEditing ? selectedType.disabled : false,
      };

      if (isEditing) {
        const typeDocRef = doc(db, "vehicleTypes", selectedType.id);
        await updateDoc(typeDocRef, typeData);
        toast({ title: "Vehicle Type Updated", description: `${data.name} has been updated.` });
      } else {
        if (!imageUrl) {
            toast({ variant: "destructive", title: "Image Required", description: "Please upload an image for the vehicle type." });
            return;
        }
        await addDoc(collection(db, "vehicleTypes"), typeData);
        toast({ title: "Vehicle Type Added", description: `${data.name} has been added.` });
      }

      setIsFormDialogOpen(false);
    } catch (error) {
      console.error("Error saving vehicle type:", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save the vehicle type." });
    }
  }

  async function handleDeleteType(type: VehicleType) {
    try {
      await deleteDoc(doc(db, "vehicleTypes", type.id));

      if (type.imageUrl && !type.imageUrl.includes("placehold.co")) {
        const imageRef = ref(storage, type.imageUrl);
        await deleteObject(imageRef).catch(error => {
            if (error.code !== 'storage/object-not-found') {
                throw error;
            }
            console.warn("Image file not found, may have been already deleted:", type.imageUrl);
        });
      }
      
      toast({ title: "Vehicle Type Deleted", description: "The vehicle type has been removed." });
    } catch (error) {
      console.error("Error deleting vehicle type:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the vehicle type." });
    }
  }

  async function handleToggleActive(type: VehicleType) {
    const typeDocRef = doc(db, "vehicleTypes", type.id);
    const newDisabledState = !type.disabled;
    try {
      await updateDoc(typeDocRef, { disabled: newDisabledState });
      toast({
        title: "Success",
        description: `Vehicle Type has been ${newDisabledState ? 'deactivated' : 'activated'}.`
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update vehicle type status."
      });
    }
  }
  
  return (
    <div id="vehicle-types-page" className="space-y-8">
      <div id="types-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage Vehicle Types</h1>
          <p className="text-muted-foreground">Add, edit, and manage vehicle classifications.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
            <DialogTrigger asChild>
                <Button id="add-type-button" onClick={() => { setSelectedType(null); form.reset(); }}>
                  <PlusCircle /> Add Vehicle Type
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{selectedType ? 'Edit Vehicle Type' : 'Add New Vehicle Type'}</DialogTitle>
                    <DialogDescription>
                       {selectedType ? 'Update the details for this vehicle type.' : 'Enter the details for the new vehicle type.'}
                    </DialogDescription>
                </DialogHeader>
                <VehicleTypeForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    setIsFormDialogOpen={setIsFormDialogOpen} 
                    imagePreview={imagePreview}
                    handleFileChange={handleFileChange}
                    handleRemoveImage={handleRemoveImage}
                    fileInputRef={fileInputRef}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="type-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Vehicle Type List</CardTitle>
              <CardDescription>A list of all registered vehicle types.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Filter by Name..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                className="max-w-sm"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table id="types-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-12 w-12 rounded-md" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[250px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredTypes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">No vehicle types found.</TableCell>
                </TableRow>
              ) : (
                filteredTypes.map(type => (
                  <TableRow key={type.id} id={`type-row-${type.id}`}>
                    <TableCell>
                      <Image
                        src={type.imageUrl || 'https://placehold.co/128x128.png?text=No+Image'}
                        alt={`${type.name} image`}
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded-md object-contain border"
                        data-ai-hint="vehicle type"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{type.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-sm truncate">{type.description}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {type.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{type.disabled ? 'Inactive' : 'Active'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`type-actions-button-${type.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedType(type); setIsDetailsDialogOpen(true); }}>
                              <Eye className="mr-2 h-4 w-4" /> Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedType(type); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(type)}>
                              {type.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {type.disabled ? 'Activate' : 'Deactivate'}
                            </DropdownMenuItem>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the vehicle type <span className="font-bold">{type.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteType(type)}>Continue</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Vehicle Type Details</DialogTitle>
            <DialogDescription>
              Viewing full details for {selectedType?.name}.
            </DialogDescription>
          </DialogHeader>
          {selectedType && (
            <div className="space-y-4">
                <div className="rounded-lg border overflow-hidden">
                    <Image
                        src={selectedType.imageUrl || 'https://placehold.co/400x300.png?text=No+Image'}
                        alt={`${selectedType.name} image`}
                        width={400}
                        height={300}
                        className="w-full h-auto object-contain"
                        data-ai-hint="vehicle type"
                    />
                </div>
                 <Separator />
                <div className="grid grid-cols-3 gap-x-4 gap-y-2 text-sm">
                    <p className="font-medium text-muted-foreground col-span-1">Name</p>
                    <p className="col-span-2">{selectedType.name}</p>
                    
                    <p className="font-medium text-muted-foreground col-span-1">Description</p>
                    <p className="col-span-2">{selectedType.description}</p>
                    
                    <p className="font-medium text-muted-foreground col-span-1">Status</p>
                    <p className="col-span-2">{selectedType.disabled ? "Inactive" : "Active"}</p>
                </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

    