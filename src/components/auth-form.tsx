"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2, Wallet, ListTodo } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthState = { error: null, message: null };

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const [state, formAction, isPending] = useActionState(
    isLogin ? signIn : signUp,
    initialState,
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Wallet className="size-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Дела и Финансы</h1>
          <p className="text-sm text-muted-foreground">
            Учёт доходов, расходов, бюджетов и личных задач
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{isLogin ? "Вход" : "Регистрация"}</CardTitle>
            <CardDescription>
              {isLogin
                ? "Войдите, чтобы продолжить работу с данными"
                : "Создайте аккаунт — счета и категории появятся автоматически"}
            </CardDescription>
          </CardHeader>
          <form action={formAction}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder="Минимум 6 символов"
                  minLength={6}
                  required
                />
              </div>
              {state.error && (
                <p className="text-sm text-destructive" role="alert">
                  {state.error}
                </p>
              )}
              {state.message && (
                <p className="text-sm text-emerald-600 dark:text-emerald-400" role="status">
                  {state.message}
                </p>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                {isLogin ? "Войти" : "Создать аккаунт"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                {isLogin ? "Нет аккаунта? " : "Уже есть аккаунт? "}
                <Link
                  href={isLogin ? "/register" : "/login"}
                  className="font-medium text-primary hover:underline"
                >
                  {isLogin ? "Зарегистрироваться" : "Войти"}
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>

        <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Wallet className="size-3.5" /> Финансы и бюджеты
          </span>
          <span className="flex items-center gap-1">
            <ListTodo className="size-3.5" /> Личные дела
          </span>
        </div>
      </div>
    </div>
  );
}
