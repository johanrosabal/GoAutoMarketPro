
"use client";

import { useEffect, useMemo, useState, memo } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, Eye } from "lucide-react";

// Types and Schemas
interface Brand {
  id: string;
  name: string;
}

interface VehicleType {
  id: string;
  name: string;
}

interface Model {
  id: string;
  name: string;
  brandId: string;
  vehicleTypeId: string;
  disabled?: boolean;
}

const modelFormSchema = z.object({
  name: z.string().min(1, "Model name is required."),
  brandId: z.string().min(1, "Brand is required."),
  vehicleTypeId: z.string().min(1, "Vehicle type is required."),
});

type ModelFormValues = z.infer<typeof modelFormSchema>;

interface ModelFormProps {
    form: UseFormReturn<ModelFormValues>;
    onSubmit: (data: ModelFormValues) => void;
    onCancel: () => void;
    brands: Brand[];
    vehicleTypes: VehicleType[];
    submitButtonText: string;
}

const ModelForm = memo(({ form, onSubmit, onCancel, brands, vehicleTypes, submitButtonText }: ModelFormProps) => (
    <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
                <FormField control={form.control} name="brandId" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Brand</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select a brand" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {brands.map(brand => (
                                    <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="vehicleTypeId" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Vehicle Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select a vehicle type" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {vehicleTypes.map(type => (
                                    <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Model Name</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g., Corolla, F-150" /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit">{submitButtonText}</Button>
            </DialogFooter>
        </form>
    </Form>
));
ModelForm.displayName = "ModelForm";

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<ModelFormValues>({
    resolver: zodResolver(modelFormSchema),
    defaultValues: { name: "", brandId: "", vehicleTypeId: "" },
  });

  // Fetch related data
  useEffect(() => {
    const brandsUnsub = onSnapshot(collection(db, "brands"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Brand));
      setBrands(list);
    });
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(list);
    });
    return () => {
      brandsUnsub();
      typesUnsub();
    };
  }, []);

  // Fetch models
  useEffect(() => {
    setLoading(true);
    const modelsUnsub = onSnapshot(collection(db, "models"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Model));
      setModels(list);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching models:", error);
      toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch model data." });
      setLoading(false);
    });
    return () => modelsUnsub();
  }, [toast]);

  // Reset logic for forms
  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedModel) {
            form.reset({
                name: selectedModel.name,
                brandId: selectedModel.brandId,
                vehicleTypeId: selectedModel.vehicleTypeId,
            });
        } else {
            form.reset({ name: "", brandId: "", vehicleTypeId: "" });
        }
    }
  }, [isFormDialogOpen, selectedModel, form]);

  useEffect(() => {
    if (isDetailsDialogOpen && !selectedModel) {
        setIsDetailsDialogOpen(false);
    }
  }, [isDetailsDialogOpen, selectedModel]);


  const brandsMap = useMemo(() => new Map(brands.map(b => [b.id, b.name])), [brands]);
  const typesMap = useMemo(() => new Map(vehicleTypes.map(t => [t.id, t.name])), [vehicleTypes]);

  const filteredModels = useMemo(() => {
    return models.filter(model => model.name.toLowerCase().includes(nameFilter.toLowerCase()));
  }, [models, nameFilter]);

  async function onSubmit(data: ModelFormValues) {
    const isEditing = !!selectedModel;
    const modelData = {
      ...data,
      disabled: isEditing ? selectedModel.disabled : false,
    };

    try {
      if (isEditing) {
        const modelDocRef = doc(db, "models", selectedModel.id);
        await updateDoc(modelDocRef, modelData);
        toast({ title: "Model Updated", description: `${data.name} has been updated.` });
      } else {
        await addDoc(collection(db, "models"), modelData);
        toast({ title: "Model Added", description: `${data.name} has been added.` });
      }
      setIsFormDialogOpen(false);
      setSelectedModel(null);
    } catch (error) {
      console.error("Error saving model:", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save the model." });
    }
  }

  async function handleDeleteModel(modelId: string) {
    try {
      await deleteDoc(doc(db, "models", modelId));
      toast({ title: "Model Deleted", description: "The model has been removed." });
    } catch (error) {
      console.error("Error deleting model:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the model." });
    }
  }

  async function handleToggleActive(model: Model) {
    const modelDocRef = doc(db, "models", model.id);
    const newDisabledState = !model.disabled;
    try {
      await updateDoc(modelDocRef, { disabled: newDisabledState });
      toast({
        title: "Success",
        description: `Model has been ${newDisabledState ? 'deactivated' : 'activated'}.`
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update model status."
      });
    }
  }
  
  const handleOpenDialog = (model: Model | null, type: 'form' | 'details') => {
    setSelectedModel(model);
    if(type === 'form') setIsFormDialogOpen(true);
    if(type === 'details') setIsDetailsDialogOpen(true);
  }

  return (
    <div id="models-page" className="space-y-8">
      <div id="models-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage Models</h1>
          <p className="text-muted-foreground">Add, edit, and manage vehicle models.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedModel(null); }}>
            <DialogTrigger asChild>
                <Button id="add-model-button" onClick={() => handleOpenDialog(null, 'form')}>
                  <PlusCircle /> Add Model
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{selectedModel ? 'Edit Model' : 'Add New Model'}</DialogTitle>
                    <DialogDescription>
                       {selectedModel ? 'Update the details for this model.' : 'Enter the details for the new model.'}
                    </DialogDescription>
                </DialogHeader>
                <ModelForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    brands={brands}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedModel ? 'Save Changes' : 'Add Model'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="model-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Model List</CardTitle>
              <CardDescription>A list of all registered vehicle models.</CardDescription>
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
          <Table id="models-table">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Vehicle Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredModels.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">No models found.</TableCell>
                </TableRow>
              ) : (
                filteredModels.map(model => (
                  <TableRow key={model.id} id={`model-row-${model.id}`}>
                    <TableCell className="font-medium">{model.name}</TableCell>
                    <TableCell>{brandsMap.get(model.brandId) || 'N/A'}</TableCell>
                    <TableCell>{typesMap.get(model.vehicleTypeId) || 'N/A'}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {model.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{model.disabled ? 'Inactive' : 'Active'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`model-actions-button-${model.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleOpenDialog(model, 'details')}>
                              <Eye className="mr-2 h-4 w-4" /> Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenDialog(model, 'form')}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(model)}>
                              {model.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {model.disabled ? 'Activate' : 'Deactivate'}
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
                              This action cannot be undone. This will permanently delete the model <span className="font-bold">{model.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteModel(model.id)}>Continue</AlertDialogAction>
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

      <Dialog open={isDetailsDialogOpen} onOpenChange={(isOpen) => { if(!isOpen) setSelectedModel(null); setIsDetailsDialogOpen(isOpen); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Model Details</DialogTitle>
            <DialogDescription>Viewing full details for {selectedModel?.name}.</DialogDescription>
          </DialogHeader>
          {selectedModel && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <p className="font-medium text-muted-foreground">Name</p>
              <p>{selectedModel.name}</p>
              <p className="font-medium text-muted-foreground">Brand</p>
              <p>{brandsMap.get(selectedModel.brandId) || 'N/A'}</p>
              <p className="font-medium text-muted-foreground">Vehicle Type</p>
              <p>{typesMap.get(selectedModel.vehicleTypeId) || 'N/A'}</p>
              <p className="font-medium text-muted-foreground">Status</p>
              <p>{selectedModel.disabled ? "Inactive" : "Active"}</p>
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

    