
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { auth, db, storage } from "@/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Camera, Edit, User, Mail, Shield, KeyRound } from "lucide-react";

const profileFormSchema = z.object({
  fullName: z.string().min(1, "Full name is required."),
  role: z.enum(["seller", "agency", "service_provider", "buyer"]),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: string;
  photoURL?: string;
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

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      role: "buyer",
    },
  });

  useEffect(() => {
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
            role: fullProfile.role as ProfileFormValues["role"],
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
    return () => unsubscribe();
  }, [form]);

  const initials = userProfile?.fullName.split(' ').map(n => n[0]).join('') || "";

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  };

  async function onSubmit(data: ProfileFormValues) {
    if (!user) return;
    
    let photoURL = userProfile?.photoURL;

    try {
       if (profileImageFile) {
        const storageRef = ref(storage, `profile-pictures/${user.uid}`);
        await uploadBytes(storageRef, profileImageFile);
        photoURL = await getDownloadURL(storageRef);
      }

      const userDocRef = doc(db, "users", user.uid);
      const updatedProfileData = {
        fullName: data.fullName,
        role: data.role,
        photoURL,
      };

      await setDoc(userDocRef, updatedProfileData, { merge: true });
      
      setUserProfile(prev => prev ? { ...prev, ...updatedProfileData } : null);
      toast({ title: "Profile Updated", description: "Your profile has been successfully updated." });
      setIsEditing(false);
      setProfileImageFile(null);
    } catch (error) {
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update your profile." });
    }
  }

  const handleCancel = () => {
    setIsEditing(false);
    if(userProfile){
        form.reset({ fullName: userProfile.fullName, role: userProfile.role as ProfileFormValues["role"]});
        setImagePreviewUrl(userProfile.photoURL || null);
    }
    setProfileImageFile(null);
  }

  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">My Profile</h1>
        <p className="text-muted-foreground">
          View and manage your account details.
        </p>
      </div>

      {loading ? (
        <Card>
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
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <Card>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-3 gap-8">
                  <div className="md:col-span-1 flex flex-col items-center text-center">
                    <div className="relative">
                      <Avatar className="h-32 w-32 mb-4">
                        <AvatarImage src={imagePreviewUrl || `https://placehold.co/128x128.png`} data-ai-hint="person avatar" />
                        <AvatarFallback className="text-4xl">{initials}</AvatarFallback>
                      </Avatar>
                      {isEditing && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="absolute bottom-2 right-2 rounded-full bg-background"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Camera className="h-5 w-5" />
                            <span className="sr-only">Change photo</span>
                          </Button>
                          <Input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                          />
                        </>
                      )}
                    </div>
                    {isEditing ? (
                       <FormField
                          control={form.control}
                          name="fullName"
                          render={({ field }) => (
                            <FormItem className="w-full">
                              <FormControl>
                                <Input placeholder="John Doe" {...field} className="text-2xl font-bold text-center h-12" />
                              </FormControl>
                              <FormMessage className="text-center"/>
                            </FormItem>
                          )}
                        />
                    ) : (
                       <h1 className="text-2xl font-bold">{userProfile.fullName}</h1>
                    )}
                   
                    <p className="text-muted-foreground">{userProfile.email}</p>
                    
                     {isEditing ? (
                        <FormField
                            control={form.control}
                            name="role"
                            render={({ field }) => (
                            <FormItem className="mt-2 w-full">
                                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!isEditing}>
                                <FormControl>
                                    <SelectTrigger className="justify-center">
                                    <SelectValue placeholder="Select your role" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="buyer">Buyer</SelectItem>
                                    <SelectItem value="seller">Seller</SelectItem>
                                    <SelectItem value="agency">Agency</SelectItem>
                                    <SelectItem value="service_provider">Service Provider</SelectItem>
                                </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                     ) : (
                        <div className="mt-2 text-sm text-muted-foreground capitalize bg-accent px-3 py-1 rounded-full">{capitalize(userProfile.role)}</div>
                     )}
                  </div>

                  <div className="md:col-span-2 space-y-6 pt-2">
                    <Card>
                      <CardHeader>
                        <CardTitle>Account Details</CardTitle>
                        <CardDescription>Your personal and role information.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          <div className="flex items-center gap-4">
                            <Mail className="w-5 h-5 text-muted-foreground" />
                            <div className="flex-1">
                                <p className="text-sm text-muted-foreground">Email Address</p>
                                <p className="font-medium">{userProfile.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <KeyRound className="w-5 h-5 text-muted-foreground" />
                            <div className="flex-1">
                                <p className="text-sm text-muted-foreground">User ID</p>
                                <p className="font-mono text-sm">{userProfile.uid}</p>
                            </div>
                          </div>
                      </CardContent>
                    </Card>
                     {isEditing && (
                      <Card>
                        <CardHeader>
                            <CardTitle>Edit Information</CardTitle>
                            <CardDescription>Update your name and role below.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="fullName"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Full Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="John Doe" {...field} />
                                    </FormControl>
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
                                            <SelectValue placeholder="Select your role" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="buyer">Buyer</SelectItem>
                                            <SelectItem value="seller">Seller</SelectItem>
                                            <SelectItem value="agency">Agency</SelectItem>
                                            <SelectItem value="service_provider">Service Provider</SelectItem>
                                        </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t justify-end p-6 gap-2">
                 {isEditing ? (
                  <>
                    <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                    <Button type="submit">Save Changes</Button>
                  </>
                ) : (
                  <Button type="button" onClick={() => setIsEditing(true)}>
                    <Edit className="mr-2 h-4 w-4" /> Edit Profile
                  </Button>
                )}
              </CardFooter>
            </Card>
          </form>
        </Form>
      ) : (
         <Card>
            <CardHeader>
              <CardTitle>Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>Could not load user profile. Please try logging in again.</p>
            </CardContent>
         </Card>
      )}
    </div>
  );
}
