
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
  fullName: z.string().min(1, "Full name is required."),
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
        toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch user data." });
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
        title: "Success",
        description: `User has been ${newDisabledState ? 'blocked' : 'unblocked'}.`,
      });
    } catch (error) {
      console.error("Error updating user status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update user status.",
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
      toast({ title: "User Updated", description: "User details have been updated." });
      setIsEditDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error("Error updating user:", error);
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update user details." });
    }
  }

  const handleDeleteUser = async (userId: string) => {
    const userDocRef = doc(db, "users", userId);
    try {
      await deleteDoc(userDocRef);
      toast({ title: "User Deleted", description: "The user has been permanently removed." });
    } catch (error) {
      console.error("Error deleting user:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the user." });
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
          <h1 className="text-3xl font-bold font-headline">Manage Users</h1>
          <p className="text-muted-foreground">
            View and manage user accounts.
          </p>
        </div>
        <Button id="add-user-button">
          <PlusCircle className="mr-2 h-4 w-4" /> Add User
        </Button>
      </div>

      <Card id="user-list-card">
        <CardHeader>
          <CardTitle>User Accounts</CardTitle>
          <CardDescription>A list of all user accounts in the system.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="users-table">
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead className="hidden lg:table-cell">Nickname</TableHead>
                <TableHead className="hidden md:table-cell">Primary Phone</TableHead>
                <TableHead className="hidden md:table-cell">Role</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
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
                        {user.disabled ? 'Blocked' : 'Active'}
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
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsDetailsDialogOpen(true); }}>
                                <Eye className="mr-2 h-4 w-4" /> Details
                             </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditUser(user)}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleBlockUser(user)}>
                              {user.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {user.disabled ? 'Unblock' : 'Block'}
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
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the user account for
                                    <span className="font-bold"> {user.fullName}</span>.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDeleteUser(user.id)}>Continue</AlertDialogAction>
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
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update the details for {selectedUser?.fullName}.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleUpdateUser)} className="space-y-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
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
                    <FormLabel>Nickname</FormLabel>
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
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="BUYER">Buyer</SelectItem>
                        <SelectItem value="SELLER">Seller</SelectItem>
                        <SelectItem value="AGENCY">Agency</SelectItem>
                        <SelectItem value="PROVIDER">Service Provider</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>
              Full details for {selectedUser?.fullName}.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 text-sm max-h-[60vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <p className="font-medium text-muted-foreground">Full Name</p>
                    <p>{selectedUser.fullName}</p>
                    <p className="font-medium text-muted-foreground">Nickname</p>
                    <p>{selectedUser.nickname || 'N/A'}</p>
                    <p className="font-medium text-muted-foreground">Email</p>
                    <p>{selectedUser.email}</p>
                    <p className="font-medium text-muted-foreground">Role</p>
                    <p>{capitalize(selectedUser.role)}</p>
                    <p className="font-medium text-muted-foreground">Status</p>
                    <p>{selectedUser.disabled ? "Blocked" : "Active"}</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-medium mb-2">Phone Numbers</h3>
                  {selectedUser.phoneNumbers && selectedUser.phoneNumbers.length > 0 ? (
                    <div className="space-y-3">
                      {selectedUser.phoneNumbers.map((phone, index) => (
                        <div key={index} id={`phone-display-item-${index}`} className="flex items-center gap-4 p-2 border rounded-md">
                            <Smartphone className="w-5 h-5 text-muted-foreground" />
                            <div className="flex-1">
                                <p className="font-medium">{phone.number}</p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    {phone.isPrimary && <span className="flex items-center gap-1"><Star className="w-3 h-3 text-primary"/> Primary</span>}
                                    {phone.isWhatsApp && <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3 text-green-500"/> WhatsApp</span>}
                                </div>
                            </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                      <p className="text-sm text-muted-foreground">No phone numbers have been added for this user.</p>
                  )}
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
