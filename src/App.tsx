import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/AppLayout";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

const CalendarioPage = lazy(() => import("@/pages/CalendarioPage"));
const CulturasPage = lazy(() => import("@/pages/CulturasPage"));
const HistoricoPage = lazy(() => import("@/pages/HistoricoPage"));
const AreasPage = lazy(() => import("@/pages/AreasPage"));
const RelatoriosPage = lazy(() => import("@/pages/RelatoriosPage"));
const EstoquePage = lazy(() => import("@/pages/EstoquePage"));
const AuthPage = lazy(() => import("@/pages/AuthPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const PageLoader = () => (
	<div className="min-h-screen flex items-center justify-center bg-background">
		<div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
	</div>
);

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			staleTime: 1000 * 60 * 5,
		},
	},
});

function ProtectedRoutes() {
	const { user, loading } = useAuth();

	if (loading) return <PageLoader />;
	if (!user) return <Navigate to="/login" replace />;

	return (
		<Suspense fallback={<PageLoader />}>
			<Routes>
				<Route element={<AppLayout />}>
					<Route path="/" element={<CalendarioPage />} />
					<Route path="/areas" element={<AreasPage />} />
					<Route path="/culturas" element={<CulturasPage />} />
					<Route path="/estoque" element={<EstoquePage />} />
					<Route path="/historico" element={<HistoricoPage />} />
					<Route path="/relatorios" element={<RelatoriosPage />} />
				</Route>
				<Route path="*" element={<NotFound />} />
			</Routes>
		</Suspense>
	);
}

function AuthRoute() {
	const { user, loading } = useAuth();

	if (loading) return <PageLoader />;
	if (user) return <Navigate to="/" replace />;

	return (
		<Suspense fallback={<PageLoader />}>
			<AuthPage />
		</Suspense>
	);
}

export default function App() {
	return (
		<QueryClientProvider client={queryClient}>
			<TooltipProvider>
				<Sonner />
				<AuthProvider>
					<BrowserRouter>
						<Routes>
							<Route path="/login" element={<AuthRoute />} />
							<Route path="/*" element={<ProtectedRoutes />} />
						</Routes>
					</BrowserRouter>
				</AuthProvider>
			</TooltipProvider>
			<Analytics />
		</QueryClientProvider>
	);
}
