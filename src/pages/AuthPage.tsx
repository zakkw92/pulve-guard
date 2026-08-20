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
        <div className="auth-wrapper min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-emerald-950 via-green-900 to-zinc-950 p-4">
            <Card className="w-full max-w-md bg-card/95 backdrop-blur-md border border-border/40 rounded-3xl shadow-2xl p-6 md:p-8">
                <CardHeader className="text-center pb-2">
                    <div className="flex justify-center items-center mb-1">
                        <img 
                            src="/Logo.png" 
                            alt="Pulve Guard Logo" 
                            className="h-44 w-auto object-contain drop-shadow-md" 
                        />
                    </div>
                    
                    
                    <div className="space-y-1.5 mt-2">
                        <h2 className="text-sm font-extrabold tracking-[0.2em] text-primary uppercase">
                            Monitoramento e Controle de PUlverização
                        </h2>
                        <p className="text-base text-muted-foreground font-medium">
                            {isLogin ? "Entre na sua conta para continuar" : "Crie sua nova conta"}
                        </p>
                    </div>
                </CardHeader>
                <CardContent className="pt-4">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">E-mail</Label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="email"
                                    placeholder="seu@email.com"
                                    className="pl-10 h-12 rounded-xl bg-background/50 border-input"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    maxLength={255}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Senha</Label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="password"
                                    placeholder="••••••••"
                                    className="pl-10 h-12 rounded-xl bg-background/50 border-input"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    minLength={6}
                                    maxLength={128}
                                    required
                                />
                            </div>
                        </div>

                        <Button type="submit" className="w-full h-12 rounded-xl font-semibold text-base gap-2 shadow-lg shadow-primary/20 transition-all hover:scale-[1.01]" disabled={loading}>
                            {loading ? "Aguarde..." : isLogin ? "Entrar no Sistema" : "Cadastrar Conta"} <ArrowRight className="h-4 w-4" />
                        </Button>
                    </form>

                    <div className="text-center mt-6 pt-4 border-t border-border/40">
                        <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-sm font-medium text-primary hover:underline transition-colors">
                            {isLogin ? "Não tem conta? Cadastre-se gratuitamente" : "Já tem conta? Faça login"}
                        </button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}