
"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, getDocs } from "firebase/firestore";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, Eye } from "lucide-react";

// Types and Schemas
interface Country {
  id: string;
  commonName: string;
  disabled?: boolean;
}

interface Bank {
  id: string;
  countryId: string;
  bankName: string;
  swiftBic: string;
  routingNumber?: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  contactPerson: string;
  contactEmail: string;
  bankUser: string;
  disabled?: boolean;
}

const bankFormSchema = z.object({
  countryId: z.string().min(1, "El país es requerido."),
  bankName: z.string().min(1, "El nombre del banco es requerido."),
  swiftBic: z.string().min(1, "El código SWIFT/BIC es requerido."),
  routingNumber: z.string().optional(),
  address: z.string().min(1, "La dirección del banco es requerida."),
  phone: z.string().min(1, "El teléfono del banco es requerido."),
  email: z.string().email("Dirección de correo electrónico inválida."),
  website: z.string().url("URL inválida."),
  contactPerson: z.string().min(1, "La persona de contacto es requerida."),
  contactEmail: z.string().email("Correo electrónico de contacto inválido."),
  bankUser: z.string().min(1, "El usuario del banco es requerido."),
  disabled: z.boolean().optional().default(false),
});

type BankFormValues = z.infer<typeof bankFormSchema>;

export default function BanksPage() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [bankFilter, setBankFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<BankFormValues>({
    resolver: zodResolver(bankFormSchema),
  });
  
  // Fetch countries for the dropdown
  useEffect(() => {
    const countriesCollectionRef = collection(db, "countries");
    const unsubscribe = onSnapshot(countriesCollectionRef, (snapshot) => {
      const countryList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
      setCountries(countryList.filter(c => !c.disabled)); // Only show active countries
    });
    return () => unsubscribe();
  }, []);
  
  // Fetch banks in real-time
  useEffect(() => {
    setLoading(true);
    const banksCollectionRef = collection(db, "banks");
    const unsubscribe = onSnapshot(banksCollectionRef, (snapshot) => {
        const banksList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Bank));
        setBanks(banksList);
        setLoading(false);
      },
      (error) => {
        console.error("Error al obtener bancos:", error);
        toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de los bancos." });
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [toast]);
  
  // Reset form when opening/closing dialogs
  useEffect(() => {
    if (!isAddDialogOpen && !isEditDialogOpen && !isDetailsDialogOpen) {
      setSelectedBank(null);
    }
  }, [isAddDialogOpen, isEditDialogOpen, isDetailsDialogOpen]);
  
  useEffect(() => {
    if (isEditDialogOpen && selectedBank) {
      form.reset(selectedBank);
    } else {
      form.reset({
        countryId: "",
        bankName: "",
        swiftBic: "",
        routingNumber: "",
        address: "",
        phone: "",
        email: "",
        website: "",
        contactPerson: "",
        contactEmail: "",
        bankUser: "",
        disabled: false,
      });
    }
  }, [isEditDialogOpen, isAddDialogOpen, selectedBank, form]);

  const countriesMap = useMemo(() => {
    return new Map(countries.map(c => [c.id, c.commonName]));
  }, [countries]);

  const filteredBanks = useMemo(() => {
    return banks.filter(bank => {
      const bankNameMatch = bank.bankName.toLowerCase().includes(bankFilter.toLowerCase());
      const countryMatch = countryFilter ? bank.countryId === countryFilter : true;
      return bankNameMatch && countryMatch;
    });
  }, [banks, bankFilter, countryFilter]);

  async function onAddBankSubmit(data: BankFormValues) {
    try {
      await addDoc(collection(db, "banks"), data);
      toast({ title: "Banco Añadido", description: `${data.bankName} ha sido añadido.` });
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error("Error al añadir banco:", error);
      toast({ variant: "destructive", title: "Error al Añadir", description: "No se pudo añadir el banco." });
    }
  }

  async function onEditBankSubmit(data: BankFormValues) {
    if (!selectedBank) return;
    try {
      const bankDocRef = doc(db, "banks", selectedBank.id);
      await updateDoc(bankDocRef, data as any);
      toast({ title: "Banco Actualizado", description: `${data.bankName} ha sido actualizado.` });
      setIsEditDialogOpen(false);
      setSelectedBank(null);
    } catch (error) {
      console.error("Error al actualizar banco:", error);
      toast({ variant: "destructive", title: "Actualización Fallida", description: "No se pudo actualizar el banco." });
    }
  }

  async function handleDeleteBank(bankId: string) {
    try {
      await deleteDoc(doc(db, "banks", bankId));
      toast({ title: "Banco Eliminado", description: "El banco ha sido eliminado." });
    } catch (error) {
      console.error("Error al eliminar banco:", error);
      toast({ variant: "destructive", title: "Eliminación Fallida", description: "No se pudo eliminar el banco." });
    }
  }

  async function handleToggleActive(bank: Bank) {
    const bankDocRef = doc(db, "banks", bank.id);
    const newDisabledState = !bank.disabled;
    try {
      await updateDoc(bankDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `El banco ha sido ${newDisabledState ? 'desactivado' : 'activado'}.`
      });
    } catch (error) {
      console.error("Error al actualizar estado del banco:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado del banco."
      });
    }
  }

  const formatPhoneNumber = (value: string) => {
    if (!value) return value;
    const phoneNumber = value.replace(/[^\d]/g, '');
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
    return '';
  };

  const BankForm = ({ handleSubmit, onCancel, submitButtonText }: { handleSubmit: any, onCancel: () => void, submitButtonText: string }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FormField control={form.control} name="countryId" render={({ field }) => (
            <FormItem>
              <FormLabel>País</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger><SelectValue placeholder="Selecciona un país" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  {countries.map(country => (
                    <SelectItem key={country.id} value={country.id}>{country.commonName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="bankName" render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del Banco</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="swiftBic" render={({ field }) => (
            <FormItem>
              <FormLabel>Código SWIFT/BIC</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="routingNumber" render={({ field }) => (
            <FormItem>
              <FormLabel>Número de Ruta (Opcional)</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="address" render={({ field }) => (
            <FormItem>
              <FormLabel>Dirección del Banco</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem>
              <FormLabel>Teléfono del Banco</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  onChange={(e) => {
                    const formatted = formatPhoneNumber(e.target.value);
                    field.onChange(formatted);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <FormLabel>Correo del Banco</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="website" render={({ field }) => (
            <FormItem>
              <FormLabel>Sitio Web</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="contactPerson" render={({ field }) => (
            <FormItem>
              <FormLabel>Persona de Contacto</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="contactEmail" render={({ field }) => (
            <FormItem>
              <FormLabel>Correo de Contacto</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="bankUser" render={({ field }) => (
            <FormItem>
              <FormLabel>Usuario del Banco</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit">{submitButtonText}</Button>
        </DialogFooter>
      </form>
    </Form>
  );

  return (
    <div id="banks-page" className="space-y-8">
      <div id="banks-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Bancos</h1>
          <p className="text-muted-foreground">Ver y gestionar la información de los bancos.</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button id="add-bank-button"><PlusCircle /> Añadir Banco</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>Añadir Nuevo Banco</DialogTitle>
              <DialogDescription>Introduce los detalles para el nuevo banco.</DialogDescription>
            </DialogHeader>
            <BankForm handleSubmit={onAddBankSubmit} onCancel={() => setIsAddDialogOpen(false)} submitButtonText="Guardar Banco" />
          </DialogContent>
        </Dialog>
      </div>

      <Card id="bank-list-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Datos de Bancos</CardTitle>
              <CardDescription>Una lista de bancos y su información relevante.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Filtrar por Nombre de Banco..."
                value={bankFilter}
                onChange={(e) => setBankFilter(e.target.value)}
                className="max-w-sm"
              />
              <Select value={countryFilter} onValueChange={(value) => setCountryFilter(value === "all" ? "" : value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filtrar por País..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los Países</SelectItem>
                  {countries.map(country => (
                    <SelectItem key={country.id} value={country.id}>{country.commonName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table id="banks-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead>Nombre del Banco</TableHead>
                <TableHead>País</TableHead>
                <TableHead>SWIFT/BIC</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredBanks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">No se encontraron bancos.</TableCell>
                </TableRow>
              ) : (
                filteredBanks.map((bank, index) => (
                  <TableRow key={bank.id} id={`bank-row-${bank.id}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">{bank.bankName}</TableCell>
                    <TableCell>{countriesMap.get(bank.countryId) || 'N/A'}</TableCell>
                    <TableCell>{bank.swiftBic}</TableCell>
                    <TableCell>{bank.phone}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {bank.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{bank.disabled ? 'Inactivo' : 'Activo'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`bank-actions-button-${bank.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedBank(bank); setIsDetailsDialogOpen(true); }}>
                              <Eye className="mr-2 h-4 w-4" /> Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedBank(bank); setIsEditDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(bank)}>
                              {bank.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {bank.disabled ? 'Activar' : 'Desactivar'}
                            </DropdownMenuItem>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el banco <span className="font-bold">{bank.bankName}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteBank(bank.id)}>Continuar</AlertDialogAction>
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

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Editar Banco</DialogTitle>
            <DialogDescription>Actualiza los detalles para {selectedBank?.bankName}.</DialogDescription>
          </DialogHeader>
          <BankForm handleSubmit={onEditBankSubmit} onCancel={() => setIsEditDialogOpen(false)} submitButtonText="Guardar Cambios" />
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalles del Banco: {selectedBank?.bankName}</DialogTitle>
            <DialogDescription>
              Viendo los detalles completos de {selectedBank?.bankName}.
            </DialogDescription>
          </DialogHeader>
          {selectedBank && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm max-h-[60vh] overflow-y-auto pr-4">
                <p className="font-medium text-muted-foreground">País</p>
                <p>{countriesMap.get(selectedBank.countryId) || 'N/A'}</p>

                <p className="font-medium text-muted-foreground">SWIFT/BIC</p>
                <p>{selectedBank.swiftBic}</p>
                
                <p className="font-medium text-muted-foreground">Número de Ruta</p>
                <p>{selectedBank.routingNumber || 'N/A'}</p>

                <p className="font-medium text-muted-foreground">Dirección</p>
                <p>{selectedBank.address}</p>
                
                <p className="font-medium text-muted-foreground">Teléfono</p>
                <p>{selectedBank.phone}</p>

                <p className="font-medium text-muted-foreground">Correo</p>
                <p>{selectedBank.email}</p>

                <p className="font-medium text-muted-foreground">Sitio Web</p>
                <a href={selectedBank.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{selectedBank.website}</a>

                <p className="font-medium text-muted-foreground">Persona de Contacto</p>
                <p>{selectedBank.contactPerson}</p>
                
                <p className="font-medium text-muted-foreground">Correo de Contacto</p>
                <p>{selectedBank.contactEmail}</p>

                <p className="font-medium text-muted-foreground">Usuario del Banco</p>
                <p>{selectedBank.bankUser}</p>
                
                <p className="font-medium text-muted-foreground">Estado</p>
                <p>{selectedBank.disabled ? "Inactivo" : "Activo"}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
