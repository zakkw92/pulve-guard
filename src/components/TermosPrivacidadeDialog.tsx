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
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-foreground pr-8">
            <ShieldCheck className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
            Termos de Uso e Política de Privacidade (LGPD)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 text-sm text-muted-foreground py-2">
          <div className="bg-secondary/70 border border-border rounded-lg p-4 text-foreground">
            <p className="text-xs leading-relaxed">
              O <strong>Pulve Guard</strong> é comprometido com a segurança, privacidade e transparência no tratamento dos seus dados agrícolas e pessoais, atuando em conformidade com a <strong>Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018)</strong>.
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-semibold text-foreground flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              1. Uso de geolocalização (GPS)
            </h4>
            <p className="text-xs leading-relaxed">
              As coordenadas de geolocalização capturadas pelo seu navegador são utilizadas <strong>exclusivamente</strong> para consultar as condições meteorológicas em tempo real (temperatura, umidade, velocidade do vento e probabilidade de chuva) na sua região.
            </p>
            <ul className="list-disc list-inside text-xs space-y-1 pl-2">
              <li>O seu histórico de rotas e deslocamentos físicos <strong>não é rastreado nem armazenado</strong>.</li>
              <li>Você pode alterar a localização manual ou revogar o acesso a qualquer momento nas configurações do seu navegador.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-semibold text-foreground flex items-center gap-2 text-sm">
              <Lock className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              2. Proteção de dados agrícolas
            </h4>
            <p className="text-xs leading-relaxed">
              Informações relativas às suas culturas, talhões, receitas de calda, histórico de pulverização e saldo de produtos em estoque pertencem estritamente a você.
            </p>
            <ul className="list-disc list-inside text-xs space-y-1 pl-2">
              <li>Os dados são isolados por usuário no banco de dados (Supabase RLS).</li>
              <li>Seus dados <strong>jamais serão comercializados ou compartilhados com terceiros</strong>.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-semibold text-foreground flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              3. Cookies e armazenamento local
            </h4>
            <p className="text-xs leading-relaxed">
              Utilizamos armazenamento local (<em>localStorage</em>) apenas para manter sua sessão ativa de forma segura e guardar suas preferências de navegação (como o Modo Campo).
            </p>
          </div>

          <div className="space-y-1.5 border-t border-border pt-4">
            <h4 className="font-semibold text-foreground flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              4. Seus direitos
            </h4>
            <p className="text-xs leading-relaxed">
              Conforme a LGPD, você possui o direito de solicitar a confirmação, cópia, correção ou exclusão definitiva de todos os seus dados cadastrados na plataforma a qualquer momento.
            </p>
          </div>
        </div>

        <DialogFooter className="border-t border-border pt-4 flex justify-end">
          <Button type="button" onClick={() => onOpenChange(false)}>
            Entendi e concordo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
