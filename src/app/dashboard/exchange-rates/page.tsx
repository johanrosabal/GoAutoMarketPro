
"use client";

import { useEffect, useMemo, useState, memo } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, Timestamp, query, where, getDocs } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { format, startOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";


// Types and Schemas
interface Country {
  id: string;
  commonName: string;
  currencySymbol: string;
  disabled?: boolean;
}

interface ExchangeRate {
  id: string;
  countryId: string;
  date: Timestamp;
  usdToLocalRate: number;
  eurToLocalRate: number;
  recordedBy: string;
  disabled?: boolean;
}

const exchangeRateFormSchema = z.object({
  countryId: z.string().min(1, "El país es requerido."),
  date: z.date({
    required_error: "La fecha es requerida.",
  }),
  usdToLocalRate: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "La tasa debe ser un número."}).positive("La tasa debe ser positiva.")
  ),
  eurToLocalRate: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "La tasa debe ser un número."}).positive("La tasa debe ser positiva.")
  ),
});

type ExchangeRateFormValues = z.infer<typeof exchangeRateFormSchema>;

const formatCurrencyInput = (value: string): string => {
    let num = value.replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1] : '';
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return integerPart + decimalPart;
};

interface ExchangeRateFormProps {
    form: UseFormReturn<ExchangeRateFormValues>;
    onSubmit: (data: ExchangeRateFormValues) => void;
    onCancel: () => void;
    countries: Country[];
    submitButtonText: string;
}

const ExchangeRateForm = memo(({ form, onSubmit, onCancel, countries, submitButtonText }: ExchangeRateFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="countryId" render={({ field }) => (
                    <FormItem>
                        <FormLabel>País</FormLabel>
                        <Combobox
                            options={countries.map(c => ({ value: c.id, label: c.commonName }))}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Selecciona un país"
                            searchPlaceholder="Buscar país..."
                            emptyMessage="No se encontró el país."
                        />
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                        <FormItem className="flex flex-col">
                        <FormLabel>Fecha</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={"outline"}
                                className={cn(
                                    "w-[240px] pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                )}
                                >
                                {field.value ? (
                                    format(field.value, "PPP")
                                ) : (
                                    <span>Selecciona una fecha</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                date > new Date() || date < new Date("1900-01-01")
                                }
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="usdToLocalRate" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Tasa USD a Moneda Local</FormLabel>
                            <FormControl>
                                <Input
                                    type="text"
                                    className="text-right"
                                    {...field}
                                    value={field.value || ''}
                                    onChange={(e) => field.onChange(formatCurrencyInput(e.target.value))}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="eurToLocalRate" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Tasa EUR a Moneda Local</FormLabel>
                             <FormControl>
                                <Input
                                    type="text"
                                    className="text-right"
                                    {...field}
                                    value={field.value || ''}
                                    onChange={(e) => field.onChange(formatCurrencyInput(e.target.value))}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
});
ExchangeRateForm.displayName = "ExchangeRateForm";

export default function ExchangeRatesPage() {
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<ExchangeRate | null>(null);
  const { toast } = useToast();
  const [user] = useAuthState(auth);
  const [countryFilter, setCountryFilter] = useState("");
  const [dateFilter, setDateFilter] = useState<Date | undefined>();
  const [statusFilter, setStatusFilter] = useState("");


  const form = useForm<ExchangeRateFormValues>({
    resolver: zodResolver(exchangeRateFormSchema),
    defaultValues: { date: new Date() },
  });

  useEffect(() => {
    const countriesUnsub = onSnapshot(collection(db, "countries"), (snapshot) => {
      const countryList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
      setCountries(countryList.filter(c => !c.disabled));
    });

    const ratesUnsub = onSnapshot(collection(db, "exchangeRates"), (snapshot) => {
        const ratesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as ExchangeRate))
        .sort((a, b) => b.date.toMillis() - a.date.toMillis());
        setExchangeRates(ratesList);
        setLoading(false);
    });

    return () => {
        countriesUnsub();
        ratesUnsub();
    };
  }, []);

  useEffect(() => {
    if (isFormDialogOpen) {
        if (editingRate) {
            form.reset({
                countryId: editingRate.countryId,
                date: editingRate.date.toDate(),
                usdToLocalRate: editingRate.usdToLocalRate,
                eurToLocalRate: editingRate.eurToLocalRate,
            });
        } else {
            form.reset({
                countryId: "",
                date: new Date(),
                usdToLocalRate: undefined,
                eurToLocalRate: undefined,
            });
        }
    }
  }, [isFormDialogOpen, editingRate, form]);
  
  const countriesMap = useMemo(() => {
    return new Map(countries.map(c => [c.id, { name: c.commonName, symbol: c.currencySymbol }]));
  }, [countries]);

  const filteredExchangeRates = useMemo(() => {
    return exchangeRates.filter(rate => {
        const countryMatch = countryFilter ? rate.countryId === countryFilter : true;
        const dateMatch = dateFilter ? format(rate.date.toDate(), 'yyyy-MM-dd') === format(dateFilter, 'yyyy-MM-dd') : true;
        const statusMatch = statusFilter ? (rate.disabled ? 'disabled' : 'enabled') === statusFilter : true;
        return countryMatch && dateMatch && statusMatch;
    });
  }, [exchangeRates, countryFilter, dateFilter, statusFilter]);
  
  const registeredDates = useMemo(() => {
      const dateSet = new Set<number>();
      exchangeRates.forEach(rate => {
          dateSet.add(startOfDay(rate.date.toDate()).getTime());
      });
      return dateSet;
  }, [exchangeRates]);

  async function onSubmit(data: ExchangeRateFormValues) {
    if (!user) {
        toast({ variant: "destructive", title: "No Autenticado", description: "Debes iniciar sesión para realizar esta acción." });
        return;
    }

    const rateData = {
      countryId: data.countryId,
      date: Timestamp.fromDate(data.date),
      usdToLocalRate: data.usdToLocalRate,
      eurToLocalRate: data.eurToLocalRate,
      recordedBy: user.uid,
      disabled: editingRate?.disabled || false,
    };

    try {
      if (editingRate) {
        await updateDoc(doc(db, "exchangeRates", editingRate.id), rateData);
        toast({ title: "Tasa de Cambio Actualizada" });
      } else {
        await addDoc(collection(db, "exchangeRates"), rateData);
        toast({ title: "Tasa de Cambio Añadida" });
      }
      setIsFormDialogOpen(false);
    } catch (error) {
      console.error("Error guardando la tasa de cambio:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar la tasa de cambio." });
    }
  }
  
  async function handleToggleActive(rate: ExchangeRate) {
    const newDisabledState = !rate.disabled;
    try {
      await updateDoc(doc(db, "exchangeRates", rate.id), { disabled: newDisabledState });
      toast({ title: "Éxito", description: `La tasa ha sido ${newDisabledState ? 'desactivada' : 'activada'}.` });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado de la tasa."
      });
    }
  }

  async function handleDelete(rateId: string) {
    try {
      await deleteDoc(doc(db, "exchangeRates", rateId));
      toast({ title: "Tasa de Cambio Eliminada" });
    } catch (error) {
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la tasa de cambio." });
    }
  }
  
  const handleOpenDialog = (rate: ExchangeRate | null) => {
    setEditingRate(rate);
    setIsFormDialogOpen(true);
  }

  return (
    <div id="exchange-rates-page" className="space-y-8">
        <div id="exchange-rates-header" className="flex items-center justify-between">
            <div>
            <h1 className="text-3xl font-bold font-headline">Gestionar Tipos de Cambio</h1>
            <p className="text-muted-foreground">Registra y gestiona los tipos de cambio diarios.</p>
            </div>
            <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
                <DialogTrigger asChild>
                    <Button id="add-rate-button" onClick={() => handleOpenDialog(null)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Registrar Tasa
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editingRate ? 'Editar' : 'Añadir'} Tipo de Cambio</DialogTitle>
                        <DialogDescription>
                        {editingRate ? 'Actualiza los detalles de esta tasa de cambio.' : 'Introduce los detalles para la nueva tasa de cambio.'}
                        </DialogDescription>
                    </DialogHeader>
                    <ExchangeRateForm 
                        form={form} 
                        onSubmit={onSubmit} 
                        onCancel={() => setIsFormDialogOpen(false)}
                        countries={countries}
                        submitButtonText={editingRate ? 'Guardar Cambios' : 'Añadir Tasa'}
                    />
                </DialogContent>
            </Dialog>
        </div>

      <Card id="rates-list-card">
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Historial de Tipos de Cambio</CardTitle>
                    <CardDescription>Una lista de todas las tasas de cambio registradas, ordenadas por fecha.</CardDescription>
                </div>
                 <div className="flex items-center gap-2">
                    <Select value={countryFilter} onValueChange={(value) => setCountryFilter(value === "all" ? "" : value)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filtrar por País" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los Países</SelectItem>
                            {countries.map(country => (
                                <SelectItem key={country.id} value={country.id}>{country.commonName}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                     <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            variant={"outline"}
                            className={cn(
                                "w-[240px] justify-start text-left font-normal",
                                !dateFilter && "text-muted-foreground"
                            )}
                            >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateFilter ? format(dateFilter, "PPP") : <span>Filtrar por Fecha</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={dateFilter}
                                onSelect={setDateFilter}
                                disabled={(date) => !registeredDates.has(startOfDay(date).getTime())}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                    {dateFilter && <Button variant="ghost" size="icon" onClick={() => setDateFilter(undefined)}><X className="h-4 w-4"/></Button>}
                     <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value === "all" ? "" : value)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filtrar por Estado" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            <SelectItem value="enabled">Activas</SelectItem>
                            <SelectItem value="disabled">Inactivas</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          <Table id="rates-table">
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>País</TableHead>
                <TableHead className="text-right">1 USD a Moneda Local</TableHead>
                <TableHead className="text-right">1 EUR a Moneda Local</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[120px] ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[120px] ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredExchangeRates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No se encontraron tasas de cambio para los filtros seleccionados.</TableCell>
                </TableRow>
              ) : (
                filteredExchangeRates.map(rate => (
                  <TableRow key={rate.id} id={`rate-row-${rate.id}`}>
                    <TableCell>{format(rate.date.toDate(), "PPP")}</TableCell>
                    <TableCell className="font-medium">{countriesMap.get(rate.countryId)?.name || 'N/A'}</TableCell>
                    <TableCell className="text-right font-mono">{countriesMap.get(rate.countryId)?.symbol} {rate.usdToLocalRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</TableCell>
                    <TableCell className="text-right font-mono">{countriesMap.get(rate.countryId)?.symbol} {rate.eurToLocalRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</TableCell>
                    <TableCell>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger>
                                {rate.disabled ? (
                                    <Ban className="h-5 w-5 text-destructive" />
                                ) : (
                                    <CheckCircle className="h-5 w-5 text-green-500" />
                                )}
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{rate.disabled ? 'Inactiva' : 'Activa'}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`rate-actions-button-${rate.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleOpenDialog(rate)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(rate)}>
                                {rate.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                {rate.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el registro de la tasa de cambio.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(rate.id)}>Continuar</AlertDialogAction>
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

    
