import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SprayCan } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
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
		<div className="auth-wrapper">
			<Card className="w-full max-w-sm">
				<CardHeader className="text-center">
					<div className="auth-logo">
						<SprayCan className="auth-logo__icon" />
					</div>
					<CardTitle className="text-xl">Pulve Guard</CardTitle>
					<p className="auth-subtitle">
						{isLogin ? "Entre na sua conta" : "Crie sua conta"}
					</p>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-4">
						<div>
							<Label>Email</Label>
							<Input
								type="email"
								placeholder="seu@email.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								maxLength={255}
								required
							/>
						</div>
						<div>
							<Label>Senha</Label>
							<Input
								type="password"
								placeholder="••••••••"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								minLength={6}
								maxLength={128}
								required
							/>
						</div>
						<Button type="submit" className="w-full" disabled={loading}>
							{loading ? "Aguarde..." : isLogin ? "Entrar" : "Criar conta"}
						</Button>
					</form>
					<div className="auth-toggle-wrapper">
						<button type="button" onClick={() => setIsLogin(!isLogin)} className="auth-toggle">
							{isLogin ? "Não tem conta? Cadastre-se" : "Já tem conta? Entre"}
						</button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
