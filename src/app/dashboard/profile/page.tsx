
"use client";

import { useEffect, useState, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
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
import { Camera, Edit, User, Mail, Shield, KeyRound, PlusCircle, Trash2, Smartphone, Star, MessageSquare } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

const phoneSchema = z.object({
  number: z.string().min(1, "Number is required."),
  isPrimary: z.boolean().default(false),
  isWhatsApp: z.boolean().default(false),
});

const profileFormSchema = z.object({
  fullName: z.string().min(1, "Full name is required."),
  nickname: z.string().optional(),
  useNicknamePublicly: z.boolean().default(false),
  role: z.enum(["BUYER", "SELLER", "AGENCY", "PROVIDER", "ADMIN"]),
  phoneNumbers: z.array(phoneSchema).optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;
type PhoneNumber = z.infer<typeof phoneSchema>;

interface UserProfile {
  uid: string;
  fullName: string;
  nickname?: string;
  useNicknamePublicly?: boolean;
  email: string;
  role: string;
  photoURL?: string;
  phoneNumbers?: PhoneNumber[];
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
      nickname: "",
      useNicknamePublicly: false,
      role: "BUYER",
      phoneNumbers: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "phoneNumbers",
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
            nickname: fullProfile.nickname || "",
            useNicknamePublicly: fullProfile.useNicknamePublicly || false,
            role: fullProfile.role as ProfileFormValues["role"],
            phoneNumbers: fullProfile.phoneNumbers || [],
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
  
  const displayName = userProfile?.useNicknamePublicly ? userProfile.nickname : userProfile?.fullName;
  const initials = displayName?.split(' ').map(n => n[0]).join('') || "";


  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  };
  
  const handlePrimaryChange = (indexToUpdate: number) => {
    const currentValues = form.getValues('phoneNumbers') || [];
    const updatedValues = currentValues.map((phone, index) => ({
      ...phone,
      isPrimary: index === indexToUpdate,
    }));
    form.setValue('phoneNumbers', updatedValues, { shouldDirty: true, shouldValidate: true });
  }

  async function onSubmit(data: ProfileFormValues) {
    if (!user || !userProfile) return;

    let photoURL = userProfile.photoURL;

    try {
      if (profileImageFile) {
        const storageRef = ref(storage, `profile-pictures/${user.uid}`);
        await uploadBytes(storageRef, profileImageFile);
        photoURL = await getDownloadURL(storageRef);
      }

      const userDocRef = doc(db, "users", user.uid);
      const updatedProfileData = {
        fullName: data.fullName,
        nickname: data.nickname,
        useNicknamePublicly: data.useNicknamePublicly,
        role: data.role,
        phoneNumbers: data.phoneNumbers,
        photoURL,
        email: userProfile.email, // Preserve existing email
        uid: userProfile.uid,       // Preserve existing UID
      };

      await setDoc(userDocRef, updatedProfileData, { merge: true });

      // Update the local state with the complete profile data
      setUserProfile(updatedProfileData);

      toast({ title: "Profile Updated", description: "Your profile has been successfully updated." });
      setIsEditing(false);
      setProfileImageFile(null);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update your profile. Please try again." });
    }
  }


  const handleCancel = () => {
    setIsEditing(false);
    if(userProfile){
        form.reset({ 
            fullName: userProfile.fullName, 
            nickname: userProfile.nickname || "",
            useNicknamePublicly: userProfile.useNicknamePublicly || false,
            role: userProfile.role as ProfileFormValues["role"],
            phoneNumbers: userProfile.phoneNumbers || [],
        });
        setImagePreviewUrl(userProfile.photoURL || null);
    }
    setProfileImageFile(null);
  }

  const capitalize = (s: string) => {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace('_', ' ');
  }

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


  return (
    <div id="profile-page" className="space-y-8">
      <div id="profile-header">
        <h1 className="text-3xl font-bold font-headline">My Profile</h1>
        <p className="text-muted-foreground">
          View and manage your account details.
        </p>
      </div>

      {loading ? (
        <Card id="profile-loading-skeleton">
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
          <form id="profile-form" onSubmit={form.handleSubmit(onSubmit)}>
            <Card id="profile-card">
              <CardContent className="p-6">
                <div className="grid md:grid-cols-3 gap-8">
                  <div id="profile-sidebar" className="md:col-span-1 flex flex-col items-center text-center">
                    <div className="relative">
                      <Avatar className="h-32 w-32 mb-4" id="profile-avatar">
                        <AvatarImage src={imagePreviewUrl || `https://placehold.co/128x128.png`} data-ai-hint="person avatar" />
                        <AvatarFallback className="text-4xl">{initials}</AvatarFallback>
                      </Avatar>
                      {isEditing && (
                        <>
                          <Button
                            id="change-photo-button"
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
                            id="upload-photo-input"
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                          />
                        </>
                      )}
                    </div>
                    
                    <h1 id="profile-full-name-display" className="text-2xl font-bold">{displayName}</h1>
                    {userProfile.useNicknamePublicly ? <p id="profile-full-name-private-display" className="text-sm text-muted-foreground">{userProfile.fullName}</p> : userProfile.nickname && <p id="profile-nickname-display" className="text-lg text-muted-foreground">@{userProfile.nickname}</p>}
                    <p id="profile-email-display-static" className="text-sm text-muted-foreground">{userProfile.email}</p>
                    <div id="profile-role-display-badge" className="mt-2 text-sm text-muted-foreground capitalize bg-accent px-3 py-1 rounded-full">{capitalize(userProfile.role)}</div>
                  </div>

                  <div id="profile-main-content" className="md:col-span-2 space-y-6 pt-2">
                    <Card id="account-details-card">
                      <CardHeader>
                        <CardTitle>Account Details</CardTitle>
                        <CardDescription>Your personal and role information.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          <div className="flex items-center gap-4">
                            <Mail className="w-5 h-5 text-muted-foreground" />
                            <div className="flex-1">
                                <p className="text-sm text-muted-foreground">Email Address</p>
                                <p id="account-details-email" className="font-medium">{userProfile.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <KeyRound className="w-5 h-5 text-muted-foreground" />
                            <div className="flex-1">
                                <p className="text-sm text-muted-foreground">User ID</p>
                                <p id="account-details-uid" className="font-mono text-sm">{userProfile.uid}</p>
                            </div>
                          </div>
                      </CardContent>
                    </Card>
                     {isEditing ? (
                      <Card id="edit-information-card">
                        <CardHeader>
                            <CardTitle>Edit Information</CardTitle>
                            <CardDescription>Update your profile details below.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="fullName"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel htmlFor="fullName-input">Full Name</FormLabel>
                                    <FormControl>
                                        <Input id="fullName-input" placeholder="John Doe" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="nickname"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel htmlFor="nickname-input">Nickname</FormLabel>
                                    <FormControl>
                                        <Input id="nickname-input" placeholder="Johnny" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="useNicknamePublicly"
                                render={({ field }) => (
                                    <FormItem id="use-nickname-switch-item" className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div className="space-y-0.5">
                                            <FormLabel htmlFor="use-nickname-switch">Use Nickname Publicly</FormLabel>
                                            <p className="text-xs text-muted-foreground">
                                                Display your nickname instead of your full name across the app.
                                            </p>
                                        </div>
                                        <FormControl>
                                            <Switch
                                            id="use-nickname-switch"
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                            {userProfile.role === 'ADMIN' && (
                              <FormField
                                  control={form.control}
                                  name="role"
                                  render={({ field }) => (
                                      <FormItem>
                                          <FormLabel htmlFor="role-select">Role</FormLabel>
                                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                                          <FormControl>
                                              <SelectTrigger id="role-select">
                                              <SelectValue placeholder="Select your role" />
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
                            )}
                            <Separator />
                            <div id="phone-numbers-section">
                               <FormLabel>Phone Numbers</FormLabel>
                               <div className="space-y-4 pt-2">
                               {fields.map((field, index) => (
                                    <div key={field.id} id={`phone-number-item-${index}`} className="flex items-end gap-2 p-3 border rounded-lg">
                                        <div className="flex-grow space-y-2">
                                            <FormField
                                                control={form.control}
                                                name={`phoneNumbers.${index}.number`}
                                                render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel htmlFor={`phone-number-input-${index}`} className="sr-only">Phone Number</FormLabel>
                                                    <FormControl>
                                                        <Input 
                                                            id={`phone-number-input-${index}`}
                                                            placeholder="(506) 8888-8888" 
                                                            {...field}
                                                            onChange={(e) => field.onChange(formatPhoneNumber(e.target.value))}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                                )}
                                            />
                                            <div className="flex items-center gap-6">
                                                <FormField
                                                    control={form.control}
                                                    name={`phoneNumbers.${index}.isPrimary`}
                                                    render={({ field }) => (
                                                    <FormItem className="flex items-center gap-2 space-y-0">
                                                        <FormControl>
                                                           <Switch id={`is-primary-switch-${index}`} checked={field.value} onCheckedChange={() => handlePrimaryChange(index)} />
                                                        </FormControl>
                                                        <FormLabel htmlFor={`is-primary-switch-${index}`} className="text-xs">Primary</FormLabel>
                                                    </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={form.control}
                                                    name={`phoneNumbers.${index}.isWhatsApp`}
                                                    render={({ field }) => (
                                                    <FormItem className="flex items-center gap-2 space-y-0">
                                                        <FormControl>
                                                            <Switch id={`is-whatsapp-switch-${index}`} checked={field.value} onCheckedChange={field.onChange}/>
                                                        </FormControl>
                                                        <FormLabel htmlFor={`is-whatsapp-switch-${index}`} className="text-xs">WhatsApp</FormLabel>
                                                    </FormItem>
                                                    )}
                                                />
                                            </div>
                                        </div>
                                        <Button id={`remove-phone-button-${index}`} type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                id="add-phone-button"
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => append({ number: "", isPrimary: fields.length === 0, isWhatsApp: false })}
                                >
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Phone Number
                                </Button>
                               </div>
                            </div>

                        </CardContent>
                      </Card>
                    ): (
                         <Card id="contact-information-card">
                            <CardHeader>
                                <CardTitle>Contact Information</CardTitle>
                                <CardDescription>Your phone numbers for communication.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {userProfile.phoneNumbers && userProfile.phoneNumbers.length > 0 ? (
                                    <div className="space-y-4">
                                        {userProfile.phoneNumbers.map((phone, index) => (
                                            <div key={index} id={`phone-display-item-${index}`} className="flex items-center gap-4">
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
                                    <p id="no-phone-numbers-message" className="text-sm text-muted-foreground">No phone numbers added yet.</p>
                                )}
                            </CardContent>
                         </Card>
                    )}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t justify-end p-6 gap-2">
                 {isEditing ? (
                  <>
                    <Button id="cancel-edit-button" type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                    <Button id="save-changes-button" type="submit">Save Changes</Button>
                  </>
                ) : (
                  <Button id="edit-profile-button" type="button" onClick={() => setIsEditing(true)}>
                    <Edit className="mr-2 h-4 w-4" /> Edit Profile
                  </Button>
                )}
              </CardFooter>
            </Card>
          </form>
        </Form>
      ) : (
         <Card id="profile-error-card">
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
