
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";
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
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, Eye, Smartphone, Star, MessageSquare } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";


interface PhoneNumber {
  number: string;
  isPrimary: boolean;
  isWhatsApp: boolean;
}

interface User {
  id: string;
  fullName: string;
  nickname?: string;
  email: string;
  role: string;
  photoURL?: string;
  phoneNumbers?: PhoneNumber[];
  disabled?: boolean;
}

const userFormSchema = z.object({
  fullName: z.string().min(1, "El nombre completo es requerido."),
  nickname: z.string().optional(),
  role: z.enum(["BUYER", "SELLER", "AGENCY", "PROVIDER", "ADMIN"]),
});

type UserFormValues = z.infer<typeof userFormSchema>;


export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const { toast } = useToast();

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
  });

  useEffect(() => {
    const usersCollectionRef = collection(db, "users");
    setLoading(true);

    const unsubscribe = onSnapshot(usersCollectionRef, 
      (snapshot) => {
        const usersList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as User[];
        setUsers(usersList);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching users in real-time:", error);
        toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de los usuarios." });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [toast]);
  
  useEffect(() => {
    if (selectedUser && isEditDialogOpen) {
      form.reset({
        fullName: selectedUser.fullName,
        nickname: selectedUser.nickname || '',
        role: selectedUser.role as UserFormValues['role'],
      });
    }
  }, [selectedUser, isEditDialogOpen, form]);


  const handleToggleBlockUser = async (user: User) => {
    const userDocRef = doc(db, "users", user.id);
    const newDisabledState = !user.disabled;
    try {
      await updateDoc(userDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `El usuario ha sido ${newDisabledState ? 'bloqueado' : 'desbloqueado'}.`,
      });
    } catch (error) {
      console.error("Error updating user status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado del usuario.",
      });
    }
  };
  
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsEditDialogOpen(true);
  };
  
  const handleUpdateUser = async (data: UserFormValues) => {
    if (!selectedUser) return;
    const userDocRef = doc(db, "users", selectedUser.id);
    try {
      await updateDoc(userDocRef, data);
      toast({ title: "Usuario Actualizado", description: "Los detalles del usuario han sido actualizados." });
      setIsEditDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error("Error updating user:", error);
      toast({ variant: "destructive", title: "Actualización Fallida", description: "No se pudieron actualizar los detalles del usuario." });
    }
  }

  const handleDeleteUser = async (userId: string) => {
    const userDocRef = doc(db, "users", userId);
    try {
      await deleteDoc(userDocRef);
      toast({ title: "Usuario Eliminado", description: "El usuario ha sido eliminado permanentemente." });
    } catch (error) {
      console.error("Error deleting user:", error);
      toast({ variant: "destructive", title: "Eliminación Fallida", description: "No se pudo eliminar el usuario." });
    }
  };
  
  const capitalize = (s: string) => {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace('_', ' ');
  }

  return (
    <div id="users-page" className="space-y-8">
      <div id="users-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Usuarios</h1>
          <p className="text-muted-foreground">
            Ver y gestionar las cuentas de usuario.
          </p>
        </div>
        <Button id="add-user-button">
          <PlusCircle className="mr-2 h-4 w-4" /> Añadir Usuario
        </Button>
      </div>

      <Card id="user-list-card">
        <CardHeader>
          <CardTitle>Cuentas de Usuario</CardTitle>
          <CardDescription>Una lista de todas las cuentas de usuario en el sistema.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="users-table">
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead className="hidden lg:table-cell">Apodo</TableHead>
                <TableHead className="hidden md:table-cell">Teléfono Principal</TableHead>
                <TableHead className="hidden md:table-cell">Rol</TableHead>
                <TableHead className="hidden sm:table-cell">Estado</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="flex items-center gap-4">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="space-y-1">
                          <Skeleton className="h-4 w-[150px]" />
                          <Skeleton className="h-3 w-[200px]" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-[120px]" /></TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Skeleton className="h-6 w-[80px] rounded-full" />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Skeleton className="h-6 w-[80px] rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-8 w-8" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                users.map(user => {
                  const primaryPhone = user.phoneNumbers?.find(p => p.isPrimary)?.number;
                  return (
                  <TableRow key={user.id} id={`user-row-${user.id}`} className={user.disabled ? "bg-muted/50" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={user.photoURL || `https://placehold.co/100x100.png`} alt={user.fullName} data-ai-hint="person avatar" />
                          <AvatarFallback>{user.fullName.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{user.fullName}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{user.nickname || 'N/A'}</TableCell>
                    <TableCell className="hidden md:table-cell">{primaryPhone || 'N/A'}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{capitalize(user.role)}</Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant={user.disabled ? 'destructive' : 'default'}>
                        {user.disabled ? 'Bloqueado' : 'Activo'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                       <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              id={`user-actions-button-${user.id}`}
                              aria-haspopup="true"
                              size="icon"
                              variant="ghost"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsDetailsDialogOpen(true); }}>
                                <Eye className="mr-2 h-4 w-4" /> Detalles
                             </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditUser(user)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleBlockUser(user)}>
                              {user.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {user.disabled ? 'Desbloquear' : 'Bloquear'}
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
                                <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Esto eliminará permanentemente la cuenta de usuario de
                                    <span className="font-bold"> {user.fullName}</span>.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDeleteUser(user.id)}>Continuar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                       </AlertDialog>
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Actualiza los detalles de {selectedUser?.fullName}.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleUpdateUser)} className="space-y-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre Completo</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="nickname"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Apodo</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rol</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un rol" />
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
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>Guardar Cambios</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalles del Usuario</DialogTitle>
            <DialogDescription>
              Viendo los detalles completos de {selectedUser?.fullName}.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 text-sm max-h-[60vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <p className="font-medium text-muted-foreground">Nombre Completo</p>
                    <p>{selectedUser.fullName}</p>
                    <p className="font-medium text-muted-foreground">Apodo</p>
                    <p>{selectedUser.nickname || 'N/A'}</p>
                    <p className="font-medium text-muted-foreground">Correo Electrónico</p>
                    <p>{selectedUser.email}</p>
                    <p className="font-medium text-muted-foreground">Rol</p>
                    <p>{capitalize(selectedUser.role)}</p>
                    <p className="font-medium text-muted-foreground">Estado</p>
                    <p>{selectedUser.disabled ? "Bloqueado" : "Activo"}</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-medium mb-2">Números de Teléfono</h3>
                  {selectedUser.phoneNumbers && selectedUser.phoneNumbers.length > 0 ? (
                    <div className="space-y-3">
                      {selectedUser.phoneNumbers.map((phone, index) => (
                        <div key={index} id={`phone-display-item-${index}`} className="flex items-center gap-4 p-2 border rounded-md">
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
                      <p className="text-sm text-muted-foreground">No se han añadido números de teléfono para este usuario.</p>
                  )}
                </div>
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
