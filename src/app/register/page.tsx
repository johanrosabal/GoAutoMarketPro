import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { RegisterForm } from "@/components/auth/register-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function RegisterPage() {
  return (
    <AuthLayout>
      <Card id="register-card" className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Registro</CardTitle>
          <CardDescription>
            Crea una cuenta para empezar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm />
        </CardContent>
        <CardFooter className="text-sm">
          ¿Ya tienes una cuenta?&nbsp;
          <Link href="/login" id="login-link" className="underline hover:text-primary">
            Inicia sesión
          </Link>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}

    