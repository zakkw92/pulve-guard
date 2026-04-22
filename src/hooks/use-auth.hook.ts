import { AuthContextType } from "@/types/auth-context.types";
import { createContext, useContext } from "react";

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
