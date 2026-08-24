import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Lock, MapPin, FileText, CheckCircle2 } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TermosPrivacidadeDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-foreground">
            <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            Termos de Uso & Política de Privacidade (LGPD)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 text-sm text-muted-foreground py-2">
          {/* Introdução */}
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 text-emerald-950 dark:text-emerald-200">
            <p className="font-medium text-xs leading-relaxed">
              O <strong>Pulve Guard</strong> é comprometido com a segurança, privacidade e transparência no tratamento dos seus dados agrícolas e pessoais, atuando em total conformidade com a <strong>Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018)</strong>.
            </p>
          </div>

          {/* Seção 1: Uso da Geolocalização */}
          <div className="space-y-2">
            <h4 className="font-bold text-foreground flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-emerald-600" /> 1. Uso de Geolocalização (GPS)
            </h4>
            <p className="text-xs leading-relaxed">
              As coordenadas de geolocalização capturadas pelo seu navegador são utilizadas <strong>exclusivamente</strong> para consultar as condições meteorológicas em tempo real (temperatura, umidade, velocidade do vento e probabilidade de chuva) na sua região. 
            </p>
            <ul className="list-disc list-inside text-xs space-y-1 pl-2 text-muted-foreground">
              <li>O seu histórico de rotas e deslocamentos físicos <strong>não é rastreado nem armazenado</strong>.</li>
              <li>Você pode alterar a localização manual ou revogar o acesso a qualquer momento nas configurações do seu navegador.</li>
            </ul>
          </div>

          {/* Seção 2: Dados Agrícolas e Estoque */}
          <div className="space-y-2">
            <h4 className="font-bold text-foreground flex items-center gap-2 text-base">
              <Lock className="h-4 w-4 text-emerald-600" /> 2. Proteção de Dados Agrícolas
            </h4>
            <p className="text-xs leading-relaxed">
              Informações relativas às suas culturas, talhões, receitas de calda, histórico de pulverização e saldo de produtos em estoque pertencem estritamente a você.
            </p>
            <ul className="list-disc list-inside text-xs space-y-1 pl-2 text-muted-foreground">
              <li>Os dados são armazenados com criptografia de ponta a ponta no banco de dados isolado (Supabase RLS).</li>
              <li>Seus dados <strong>jamais serão comercializados ou compartilhados com terceiros</strong>.</li>
            </ul>
          </div>

          {/* Seção 3: Cookies e Armazenamento Local */}
          <div className="space-y-2">
            <h4 className="font-bold text-foreground flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-emerald-600" /> 3. Cookies & Armazenamento Local
            </h4>
            <p className="text-xs leading-relaxed">
              Utilizamos armazenamento local (<em>localStorage</em>) apenas para manter sua sessão ativa de forma segura e guardar suas preferências de navegação.
            </p>
          </div>

          {/* Seção 4: Direitos do Titular (LGPD) */}
          <div className="space-y-2 border-t pt-4">
            <h4 className="font-bold text-foreground flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> 4. Seus Direitos
            </h4>
            <p className="text-xs leading-relaxed">
              Conforme a LGPD, você possui o direito de solicitar a confirmação, cópia, correção ou exclusão definitiva de todos os seus dados cadastrados na plataforma a qualquer momento.
            </p>
          </div>
        </div>

        <DialogFooter className="border-t pt-4 flex justify-end">
          <Button
            onClick={() => onOpenChange(false)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl"
          >
            Entendi e Concordo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
