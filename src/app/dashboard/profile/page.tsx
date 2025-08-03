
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
import { Camera } from "lucide-react";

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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">My Profile</h1>
        <p className="text-muted-foreground">
          View and manage your account details.
        </p>
      </div>
      <Card className="max-w-2xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>
                This is your public display name and other account information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {loading ? (
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <Skeleton className="h-24 w-24 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-[250px]" />
                      <Skeleton className="h-4 w-[200px]" />
                    </div>
                  </div>
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : userProfile ? (
                <>
                  <div className="flex items-center gap-4">
                     <div className="relative">
                        <Avatar className="h-24 w-24">
                            <AvatarImage src={imagePreviewUrl || `https://placehold.co/100x100.png`} data-ai-hint="person avatar" />
                            <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        {isEditing && (
                            <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="absolute bottom-0 right-0 rounded-full"
                            onClick={() => fileInputRef.current?.click()}
                            >
                            <Camera className="h-4 w-4" />
                            <span className="sr-only">Change photo</span>
                            </Button>
                        )}
                        <Input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                        />
                    </div>

                    <div>
                      <h2 className="text-2xl font-semibold">{userProfile.fullName}</h2>
                      <p className="text-muted-foreground">{userProfile.email}</p>
                    </div>
                  </div>

                  <FormItem>
                    <FormLabel>User ID</FormLabel>
                    <Input readOnly disabled value={userProfile.uid} />
                  </FormItem>

                   <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <Input readOnly disabled value={userProfile.email} />
                  </FormItem>

                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} readOnly={!isEditing} disabled={!isEditing} />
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
                         <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!isEditing}>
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
                </>
              ) : (
                <p>Could not load user profile.</p>
              )}
            </CardContent>
            {userProfile && (
              <CardFooter className="border-t px-6 py-4">
                {isEditing ? (
                  <div className="flex justify-end gap-2 w-full">
                    <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                    <Button type="submit">Save Changes</Button>
                  </div>
                ) : (
                  <Button type="button" onClick={() => setIsEditing(true)}>Edit Profile</Button>
                )}
              </CardFooter>
            )}
          </form>
        </Form>
      </Card>
    </div>
  );
}
