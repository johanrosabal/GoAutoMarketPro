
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
import { MoreHorizontal, Pencil, Trash2, Ban, CheckCircle, Eye } from "lucide-react";


// Types and Schemas
interface Bank {
  id: string;
  bankName: string;
  disabled?: boolean;
}

interface Country {
  id: string;
  currencyName: string;
  currencySymbol: string;
  disabled?: boolean;
}

interface Currency {
    name: string;
    symbol: string;
}

interface Account {
  id: string;
  bankId: string;
  accountHolderName: string;
  accountType: string;
  accountNumber: string;
  iban: string;
  mobilePayment?: string;
  currencyName: string;
  currencySymbol: string;
  balance: number;
  disabled?: boolean;
}

const accountFormSchema = z.object({
  bankId: z.string().min(1, "Bank is required."),
  accountHolderName: z.string().min(1, "Account holder name is required."),
  accountType: z.string().min(1, "Account type is required."),
  accountNumber: z.string().min(1, "Account number is required."),
  iban: z.string().min(1, "IBAN is required."),
  mobilePayment: z.string().optional(),
  currency: z.string().min(1, "Currency is required."), // This will hold the JSON string of Currency object
  balance: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "Balance must be a number."}).positive("Balance must be a positive number.")
  ),
  disabled: z.boolean().optional().default(false),
});

type AccountFormValues = z.infer<typeof accountFormSchema>;

const formatCurrencyInput = (value: string | number): string => {
    let num = String(value).replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1].slice(0, 2) : '';

    if (integerPart.length > 12) {
      integerPart = integerPart.slice(0, 12);
    }

    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    return integerPart + decimalPart;
};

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

interface AccountFormProps {
    handleSubmit: (data: AccountFormValues) => void;
    onCancel?: () => void;
    submitButtonText: string;
    showCancel?: boolean;
    form: UseFormReturn<AccountFormValues>;
    banks: Bank[];
    uniqueCurrencies: Currency[];
}


const AccountForm = memo(({ handleSubmit, onCancel, submitButtonText, showCancel = false, form, banks, uniqueCurrencies }: AccountFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormField control={form.control} name="bankId" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Banco</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                        <SelectTrigger><SelectValue placeholder="Selecciona un banco" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {banks.map(bank => (
                            <SelectItem key={bank.id} value={bank.id}>{bank.bankName}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="accountHolderName" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Nombre del Titular</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="accountType" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Tipo de Cuenta</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="accountNumber" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Número de Cuenta</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="iban" render={({ field }) => (
                    <FormItem>
                    <FormLabel>IBAN</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField
                    control={form.control}
                    name="mobilePayment"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Pago Móvil</FormLabel>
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
                    )}
                />
                <FormField control={form.control} name="currency" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Moneda</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                        <SelectTrigger><SelectValue placeholder="Selecciona una moneda" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {uniqueCurrencies.map(currency => (
                            <SelectItem key={currency.symbol} value={JSON.stringify(currency)}>{currency.name} ({currency.symbol})</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField
                    control={form.control}
                    name="balance"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Saldo</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    type="text"
                                    className="text-right"
                                    onChange={(e) => {
                                        const formattedValue = formatCurrencyInput(e.target.value);
                                        field.onChange(formattedValue);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === '-') {
                                            e.preventDefault();
                                        }
                                    }}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                <div className="flex justify-end gap-2">
                {showCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
                <Button type="submit" disabled={form.formState.isSubmitting}>{submitButtonText}</Button>
                </div>
            </form>
        </Form>
    );
});
AccountForm.displayName = "AccountForm";


export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [bankFilter, setBankFilter] = useState("");
  const [holderFilter, setHolderFilter] = useState("");
  const [accountNumberFilter, setAccountNumberFilter] = useState("");
  const { toast } = useToast();

  const defaultValues: AccountFormValues = {
    bankId: "",
    accountHolderName: "",
    accountType: "",
    accountNumber: "",
    iban: "",
    mobilePayment: "",
    currency: "",
    balance: 0,
    disabled: false,
  };

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues,
  });
  
  const resetForm = () => {
    form.reset(defaultValues);
  }

  // Fetch banks for the dropdown
  useEffect(() => {
    const banksCollectionRef = collection(db, "banks");
    const unsubscribe = onSnapshot(banksCollectionRef, (snapshot) => {
      const bankList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Bank));
      setBanks(bankList.filter(b => !b.disabled)); // Only show active banks
    });
    return () => unsubscribe();
  }, []);

  // Fetch countries for currency dropdown
  useEffect(() => {
    const countriesCollectionRef = collection(db, "countries");
    const unsubscribe = onSnapshot(countriesCollectionRef, (snapshot) => {
      const countryList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
      setCountries(countryList);
    });
    return () => unsubscribe();
  }, []);

  // Fetch accounts in real-time
  useEffect(() => {
    setLoading(true);
    const accountsCollectionRef = collection(db, "accounts");
    const unsubscribe = onSnapshot(accountsCollectionRef, (snapshot) => {
        const accountsList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Account));
        setAccounts(accountsList);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching accounts:", error);
        toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch account data." });
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [toast]);
  
  const formatCurrency = (amount: number, currencySymbol: string) => {
    const options: Intl.NumberFormatOptions = {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    };
    
    const formattedAmount = new Intl.NumberFormat("es-CR", options).format(amount);
    
    return `${currencySymbol || ''} ${formattedAmount}`;
  };
  
  // Reset form when opening/closing dialogs or on form submission
  useEffect(() => {
    if (isEditDialogOpen && selectedAccount) {
        const currencyValue = JSON.stringify({ name: selectedAccount.currencyName, symbol: selectedAccount.currencySymbol });
        form.reset({
          ...selectedAccount,
          balance: formatCurrencyInput(selectedAccount.balance) as any,
          mobilePayment: selectedAccount.mobilePayment || "",
          currency: currencyValue,
      });
    } else {
      resetForm();
    }
  }, [isEditDialogOpen, selectedAccount, form]);

  const banksMap = useMemo(() => {
    return new Map(banks.map(b => [b.id, b.bankName]));
  }, [banks]);

  const uniqueCurrencies = useMemo(() => {
    const currencySet = new Map<string, Currency>();
    countries.forEach(country => {
        if (country.currencySymbol && !currencySet.has(country.currencySymbol)) {
            currencySet.set(country.currencySymbol, {
                symbol: country.currencySymbol,
                name: country.currencyName,
            });
        }
    });
    return Array.from(currencySet.values());
  }, [countries]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter(account => {
      const bankMatch = bankFilter ? account.bankId === bankFilter : true;
      const holderMatch = account.accountHolderName.toLowerCase().includes(holderFilter.toLowerCase());
      const numberMatch = account.accountNumber.toLowerCase().includes(accountNumberFilter.toLowerCase());
      return bankMatch && holderMatch && numberMatch;
    });
  }, [accounts, bankFilter, holderFilter, accountNumberFilter]);

  async function onAddAccountSubmit(data: AccountFormValues) {
    try {
      const { currency, ...restData } = data;
      const parsedCurrency = JSON.parse(currency) as Currency;
      const finalData = {
        ...restData,
        currencyName: parsedCurrency.name,
        currencySymbol: parsedCurrency.symbol,
      };

      await addDoc(collection(db, "accounts"), finalData);
      toast({ title: "Account Added", description: `The new account has been added.` });
      resetForm();
    } catch (error) {
      console.error("Error adding account:", error);
      toast({ variant: "destructive", title: "Add Failed", description: "Could not add the account." });
    }
  }

  async function onEditAccountSubmit(data: AccountFormValues) {
    if (!selectedAccount) return;
    try {
        const { currency, ...restData } = data;
        const parsedCurrency = JSON.parse(currency) as Currency;
        const finalData = {
            ...restData,
            currencyName: parsedCurrency.name,
            currencySymbol: parsedCurrency.symbol,
        };
      const accountDocRef = doc(db, "accounts", selectedAccount.id);
      await updateDoc(accountDocRef, finalData as any);
      toast({ title: "Account Updated", description: "The account has been updated." });
      setIsEditDialogOpen(false);
      setSelectedAccount(null);
    } catch (error) {
      console.error("Error updating account:", error);
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update the account." });
    }
  }

  async function handleDeleteAccount(accountId: string) {
    try {
      await deleteDoc(doc(db, "accounts", accountId));
      toast({ title: "Account Deleted", description: "The account has been removed." });
    } catch (error) {
      console.error("Error deleting account:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the account." });
    }
  }

  async function handleToggleActive(account: Account) {
    const accountDocRef = doc(db, "accounts", account.id);
    const newDisabledState = !account.disabled;
    try {
      await updateDoc(accountDocRef, { disabled: newDisabledState });
      toast({
        title: "Success",
        description: `Account has been ${newDisabledState ? 'deactivated' : 'activated'}.`
      });
    } catch (error) {
      console.error("Error updating account status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update account status."
      });
    }
  }

  return (
    <div id="accounts-page" className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Gestión de Cuentas Bancarias</h1>
        <p className="text-muted-foreground">Gestiona las cuentas bancarias individuales de la plataforma.</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Añadir Nueva Cuenta Bancaria</CardTitle>
          <CardDescription>Introduce los detalles de la nueva cuenta bancaria.</CardDescription>
        </CardHeader>
        <CardContent>
          <AccountForm 
            handleSubmit={onAddAccountSubmit} 
            submitButtonText="Añadir Cuenta" 
            onCancel={resetForm}
            showCancel={true}
            form={form}
            banks={banks}
            uniqueCurrencies={uniqueCurrencies}
            />
        </CardContent>
      </Card>

      <Card id="account-list-card">
        <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Lista de Cuentas Bancarias</CardTitle>
                <CardDescription>Una lista de todas las cuentas bancarias registradas.</CardDescription>
              </div>
              <div className="flex gap-2">
                 <Select value={bankFilter} onValueChange={(value) => setBankFilter(value === "all" ? "" : value)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filtrar por Banco..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los Bancos</SelectItem>
                      {banks.map(bank => (
                        <SelectItem key={bank.id} value={bank.id}>{bank.bankName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                 <Input
                    placeholder="Filtrar por Titular..."
                    value={holderFilter}
                    onChange={(e) => setHolderFilter(e.target.value)}
                    className="max-w-sm"
                  />
                  <Input
                    placeholder="Filtrar por Nº Cuenta..."
                    value={accountNumberFilter}
                    onChange={(e) => setAccountNumberFilter(e.target.value)}
                    className="max-w-sm"
                  />
              </div>
            </div>
        </CardHeader>
        <CardContent>
          <Table id="accounts-table">
            <TableHeader>
              <TableRow>
                <TableHead>Banco</TableHead>
                <TableHead>Titular</TableHead>
                <TableHead>Número de Cuenta</TableHead>
                <TableHead>Saldo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredAccounts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No se encontraron cuentas.</TableCell>
                </TableRow>
              ) : (
                filteredAccounts.map(account => (
                  <TableRow key={account.id} id={`account-row-${account.id}`}>
                    <TableCell className="font-medium">{banksMap.get(account.bankId) || 'N/A'}</TableCell>
                    <TableCell>{account.accountHolderName}</TableCell>
                    <TableCell>{account.accountNumber}</TableCell>
                    <TableCell>{formatCurrency(account.balance, account.currencySymbol)}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {account.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{account.disabled ? 'Inactiva' : 'Activa'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`account-actions-button-${account.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedAccount(account); setIsDetailsDialogOpen(true); }}>
                              <Eye className="mr-2 h-4 w-4" /> Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedAccount(account); setIsEditDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(account)}>
                              {account.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {account.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la cuenta de <span className="font-bold">{account.accountHolderName}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteAccount(account.id)}>Continuar</AlertDialogAction>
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
            <DialogTitle>Editar Cuenta Bancaria</DialogTitle>
            <DialogDescription>Actualiza los detalles de la cuenta de {selectedAccount?.accountHolderName}.</DialogDescription>
          </DialogHeader>
          <div className="p-4">
             <AccountForm 
                handleSubmit={onEditAccountSubmit} 
                onCancel={() => setIsEditDialogOpen(false)} 
                submitButtonText="Guardar Cambios" 
                showCancel={true} 
                form={form}
                banks={banks}
                uniqueCurrencies={uniqueCurrencies}
              />
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalles de la Cuenta</DialogTitle>
            <DialogDescription>
              Viendo los detalles completos de la cuenta de {selectedAccount?.accountHolderName}.
            </DialogDescription>
          </DialogHeader>
          {selectedAccount && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm max-h-[60vh] overflow-y-auto pr-4">
                <p className="font-medium text-muted-foreground">Banco</p>
                <p>{banksMap.get(selectedAccount.bankId) || 'N/A'}</p>
                <p className="font-medium text-muted-foreground">Tipo de Cuenta</p>
                <p>{selectedAccount.accountType}</p>
                <p className="font-medium text-muted-foreground">IBAN</p>
                <p>{selectedAccount.iban}</p>
                <p className="font-medium text-muted-foreground">Pago Móvil</p>
                <p>{selectedAccount.mobilePayment || 'N/A'}</p>
                <p className="font-medium text-muted-foreground">Moneda</p>
                <p>{selectedAccount.currencyName} ({selectedAccount.currencySymbol})</p>
                <p className="font-medium text-muted-foreground">Saldo</p>
                <p>{formatCurrency(selectedAccount.balance, selectedAccount.currencySymbol)}</p>
                <p className="font-medium text-muted-foreground">Estado</p>
                <p>{selectedAccount.disabled ? "Inactiva" : "Activa"}</p>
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
