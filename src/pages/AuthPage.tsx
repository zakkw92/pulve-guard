import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowRight, Lock, Mail } from "lucide-react";
import "../styles/AuthPage.css";

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { signIn, signUp } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password.trim()) {
            toast.error("Preencha todos os campos");
            return;
        }
        if (password.length < 6) {
            toast.error("A senha deve ter pelo menos 6 caracteres");
            return;
        }

        setLoading(true);
        const { error } = isLogin
            ? await signIn(email, password)
            : await signUp(email, password);
        setLoading(false);

        if (error) {
            toast.error(error.message);
        } else if (!isLogin) {
            toast.success("Conta criada! Verifique seu email para confirmar.");
        }
    };

    return (
        <div className="auth-wrapper min-h-screen w-full flex items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md bg-card border border-border rounded-xl p-6 md:p-8">
                <CardHeader className="text-center pb-2 space-y-3">
                    <div className="flex justify-center items-center">
                        <img
                            src="/Logo.png"
                            alt="Pulve Guard Logo"
                            className="h-28 w-auto object-contain"
                        />
                    </div>

                    <div className="space-y-1">
                        <h1 className="text-xl font-bold text-foreground tracking-tight">
                            Pulve Guard
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isLogin
                                ? "Entre na sua conta para gerenciar pulverizações"
                                : "Crie sua conta para iniciar o controle de campo"}
                        </p>
                    </div>
                </CardHeader>
                <CardContent className="pt-4">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="auth-email" className="text-sm font-medium text-foreground">
                                E-mail
                            </Label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    id="auth-email"
                                    type="email"
                                    placeholder="seu@email.com"
                                    className="pl-10 h-11 rounded-lg bg-background border-input"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    maxLength={255}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="auth-password" className="text-sm font-medium text-foreground">
                                Senha
                            </Label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    id="auth-password"
                                    type="password"
                                    placeholder="Mínimo 6 caracteres"
                                    className="pl-10 h-11 rounded-lg bg-background border-input"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    minLength={6}
                                    maxLength={128}
                                    required
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-11 rounded-lg font-semibold text-sm gap-2 transition-colors"
                            disabled={loading}
                        >
                            {loading
                                ? "Aguarde…"
                                : isLogin
                                    ? "Entrar no sistema"
                                    : "Cadastrar conta"}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    </form>

                    <div className="text-center mt-6 pt-4 border-t border-border">
                        <button
                            type="button"
                            onClick={() => setIsLogin(!isLogin)}
                            className="text-sm font-medium text-primary hover:underline transition-colors"
                        >
                            {isLogin
                                ? "Não tem conta? Cadastre-se gratuitamente"
                                : "Já tem conta? Faça login"}
                        </button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
