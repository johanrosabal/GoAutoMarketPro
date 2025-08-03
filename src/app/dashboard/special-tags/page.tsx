
"use client";

import { useEffect, useMemo, useState, memo } from "react";
import { useForm, useFieldArray, type UseFormReturn } from "react-hook-form";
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
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ColorSelector, tailwindColors } from "@/components/ui/color-selector";
import { AnimatedBadge } from "@/components/ui/animated-badge";

// Types and Schemas
interface SpecialTag {
  id: string;
  name: string;
  price: number;
  bgColor: string;
  textColor: string;
  animatedMessages: [string, string, string];
  disabled?: boolean;
}

const specialTagFormSchema = z.object({
  name: z.string().min(1, "Tag name is required."),
  price: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "Price must be a number."}).nonnegative("Price cannot be negative.")
  ),
  bgColor: z.string().min(1, "Background color class is required."),
  textColor: z.string().min(1, "Text color class is required."),
  animatedMessages: z.tuple([
      z.string().optional(),
      z.string().optional(),
      z.string().optional(),
  ]).transform(arr => arr.map(s => s || "") as [string, string, string]),
});

type SpecialTagFormValues = z.infer<typeof specialTagFormSchema>;

interface SpecialTagFormProps {
    form: UseFormReturn<SpecialTagFormValues>;
    onSubmit: (data: SpecialTagFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const formatCurrencyInput = (value: string): string => {
    let num = value.replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1].slice(0, 2) : '';

    if (integerPart.length > 12) {
      integerPart = integerPart.slice(0, 12);
    }

    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    return integerPart + decimalPart;
};

const SpecialTagForm = memo(({ form, onSubmit, onCancel, submitButtonText }: SpecialTagFormProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "animatedMessages",
    });

    const watchedName = form.watch('name');
    const watchedBgColor = form.watch('bgColor');
    const watchedTextColor = form.watch('textColor');
    const watchedAnimatedMessages = form.watch('animatedMessages');


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Tag Name</FormLabel>
                            <FormControl><Input {...field} placeholder="e.g., Urgent" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Price</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    type="text"
                                    className="text-right"
                                    onChange={(e) => {
                                        const formattedValue = formatCurrencyInput(e.target.value);
                                        field.onChange(formattedValue);
                                    }}
                                />
                            </FormControl>
                            <FormDescription>Base price in USD.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField
                        control={form.control}
                        name="bgColor"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Background Color</FormLabel>
                                <ColorSelector
                                    colorType="bg"
                                    value={field.value}
                                    onChange={field.onChange}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                    <FormField
                        control={form.control}
                        name="textColor"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Text Color</FormLabel>
                                <ColorSelector
                                    colorType="text"
                                    value={field.value}
                                    onChange={field.onChange}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                    
                </div>

                <div>
                  <FormLabel>Tag Preview</FormLabel>
                  <div className="flex items-center justify-center p-4 rounded-md border border-dashed mt-2 min-h-[40px]">
                     <AnimatedBadge 
                        baseText={watchedName || "Preview"} 
                        animatedMessages={watchedAnimatedMessages} 
                        bgColor={watchedBgColor} 
                        textColor={watchedTextColor} 
                      />
                  </div>
                </div>

                <div>
                  <FormLabel>Animated Messages</FormLabel>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                      <FormField control={form.control} name="animatedMessages.0" render={({ field }) => (
                          <FormItem><FormControl><Input {...field} placeholder="Text 1" /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="animatedMessages.1" render={({ field }) => (
                          <FormItem><FormControl><Input {...field} placeholder="Text 2" /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="animatedMessages.2" render={({ field }) => (
                          <FormItem><FormControl><Input {...field} placeholder="Text 3" /></FormControl><FormMessage /></FormItem>
                      )} />
                  </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                    <Button type="submit">{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
});
SpecialTagForm.displayName = "SpecialTagForm";

export default function SpecialTagsPage() {
  const [tags, setTags] = useState<SpecialTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<SpecialTag | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<SpecialTagFormValues>({
    resolver: zodResolver(specialTagFormSchema),
    defaultValues: { name: "", price: 0, bgColor: "bg-primary", textColor: "text-primary-foreground", animatedMessages: ["", "", ""] },
  });

  useEffect(() => {
    setLoading(true);
    const tagsCollectionRef = collection(db, "specialTags");
    const unsubscribe = onSnapshot(tagsCollectionRef, (snapshot) => {
      const tagsList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SpecialTag));
      setTags(tagsList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching special tags:", error);
      toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch special tags data." });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedTag) {
            form.reset({
                ...selectedTag,
                price: formatCurrencyInput(String(selectedTag.price)),
            });
        } else {
            form.reset({ name: "", price: "0", bgColor: "bg-primary", textColor: "text-primary-foreground", animatedMessages: ["", "", ""] });
        }
    }
  }, [isFormDialogOpen, selectedTag, form]);

  const filteredTags = useMemo(() => {
    return tags.filter(tag => 
      tag.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }, [tags, nameFilter]);
  
  const formatCurrency = (amount: number) => {
    const options: Intl.NumberFormatOptions = {
        style: "currency",
        currency: "USD", // Adjust currency as needed
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    };
    return new Intl.NumberFormat("en-US", options).format(amount);
  };

  async function onSubmit(data: SpecialTagFormValues) {
    const isEditing = !!selectedTag;
    const tagData = {
      ...data,
      disabled: isEditing ? selectedTag.disabled : false,
    };

    try {
      if (isEditing) {
        const tagDocRef = doc(db, "specialTags", selectedTag.id);
        await updateDoc(tagDocRef, tagData);
        toast({ title: "Tag Updated", description: `${data.name} has been updated.` });
      } else {
        await addDoc(collection(db, "specialTags"), tagData);
        toast({ title: "Tag Added", description: `${data.name} has been added.` });
      }
      setIsFormDialogOpen(false);
      setSelectedTag(null);
    } catch (error) {
      console.error("Error saving tag:", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save the special tag." });
    }
  }

  async function handleDeleteTag(tagId: string) {
    try {
      await deleteDoc(doc(db, "specialTags", tagId));
      toast({ title: "Tag Deleted", description: "The special tag has been removed." });
    } catch (error) {
      console.error("Error deleting tag:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the special tag." });
    }
  }

  async function handleToggleActive(tag: SpecialTag) {
    const tagDocRef = doc(db, "specialTags", tag.id);
    const newDisabledState = !tag.disabled;
    try {
      await updateDoc(tagDocRef, { disabled: newDisabledState });
      toast({
        title: "Success",
        description: `Tag has been ${newDisabledState ? 'deactivated' : 'activated'}.`
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update tag status."
      });
    }
  }
  
  return (
    <div id="special-tags-page" className="space-y-8">
      <div id="tags-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage Special Tags</h1>
          <p className="text-muted-foreground">Create and manage special tags for listings.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedTag(null); }}>
            <DialogTrigger asChild>
                <Button id="add-tag-button" onClick={() => setSelectedTag(null)}>
                  <PlusCircle /> Add Tag
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{selectedTag ? 'Edit Special Tag' : 'Add New Special Tag'}</DialogTitle>
                    <DialogDescription>
                       {selectedTag ? 'Update the details for this special tag.' : 'Enter the details for the new special tag.'}
                    </DialogDescription>
                </DialogHeader>
                <SpecialTagForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    submitButtonText={selectedTag ? 'Save Changes' : 'Add Tag'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="tag-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Special Tag List</CardTitle>
              <CardDescription>A list of all special tags available.</CardDescription>
            </div>
            <Input
              placeholder="Filter by Name..."
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table id="tags-table">
            <TableHeader>
              <TableRow>
                <TableHead>Preview</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-24 rounded-md" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredTags.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">No special tags found.</TableCell>
                </TableRow>
              ) : (
                filteredTags.map(tag => (
                  <TableRow key={tag.id} id={`tag-row-${tag.id}`}>
                    <TableCell>
                        <AnimatedBadge 
                           baseText={tag.name}
                           animatedMessages={tag.animatedMessages}
                           bgColor={tag.bgColor}
                           textColor={tag.textColor}
                        />
                    </TableCell>
                    <TableCell className="font-medium">{tag.name}</TableCell>
                    <TableCell>{formatCurrency(tag.price)}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {tag.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{tag.disabled ? 'Inactive' : 'Active'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`tag-actions-button-${tag.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedTag(tag); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(tag)}>
                              {tag.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {tag.disabled ? 'Activate' : 'Deactivate'}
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
                              This action cannot be undone. This will permanently delete the tag <span className="font-bold">{tag.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteTag(tag.id)}>Continue</AlertDialogAction>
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
    </div>
  );
}
