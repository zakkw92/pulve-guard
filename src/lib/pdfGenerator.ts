import jsPDF from "jspdf";
import { format, parseISO, startOfDay, endOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ResultadoCalculoCalda } from "./calculoCalda";
import type { Pulverizacao, Cultura } from "./db";

export interface ProdutoPdfCalda {
    nome: string;
    dosagemHa: string;
    unidade?: string;
    coberturaPct?: number;
    areaEfetivaHa?: number;
    porTanqueCheio: number;
    ultimoTanque: number;
    total: number;
}

export interface DadosPdfCalda {
    glebaNome?: string;
    areaHa: string;
    volumePorHectare: string;
    capacidadeTanque: string;
    nomeProduto1?: string;
    dosagemProduto1Ha?: string;
    nomeProduto2?: string;
    dosagemProduto2Ha?: string;
    produtos?: ProdutoPdfCalda[];
    resultado: {
        volumeTotalAgua: number;
        numeroTanques: number;
        temTanqueFracionado: boolean;
        volumeUltimoTanque: number;
        produto1PorTanqueCheio?: number;
        produto1UltimoTanque?: number;
        produto1Total?: number;
        produto2PorTanqueCheio?: number;
        produto2UltimoTanque?: number;
        produto2Total?: number;
    };
}

export function gerarPdfCalda(dados: DadosPdfCalda) {
    const {
        glebaNome,
        areaHa,
        volumePorHectare,
        capacidadeTanque,
        nomeProduto1,
        dosagemProduto1Ha,
        nomeProduto2,
        dosagemProduto2Ha,
        produtos,
        resultado,
    } = dados;

    const listaProdutos: ProdutoPdfCalda[] =
        produtos && produtos.length > 0
            ? produtos
            : [
                  {
                      nome: nomeProduto1 || "Produto 1",
                      dosagemHa: dosagemProduto1Ha || "0",
                      unidade: "L-kg",
                      porTanqueCheio: resultado.produto1PorTanqueCheio ?? 0,
                      ultimoTanque: resultado.produto1UltimoTanque ?? 0,
                      total: resultado.produto1Total ?? 0,
                  },
                  ...(Number(dosagemProduto2Ha) > 0
                      ? [
                            {
                                nome: nomeProduto2 || "Produto 2",
                                dosagemHa: dosagemProduto2Ha || "0",
                                unidade: "L-kg",
                                porTanqueCheio: resultado.produto2PorTanqueCheio ?? 0,
                                ultimoTanque: resultado.produto2UltimoTanque ?? 0,
                                total: resultado.produto2Total ?? 0,
                            },
                        ]
                      : []),
              ];

    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const dataAtual = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

    // Cabeçalho - Faixa verde escura (#1B4D3E)
    doc.setFillColor(27, 77, 62);
    doc.rect(0, 0, pageWidth, 40, "F");

    // Marca PULVE GUARD
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("PULVE GUARD", 15, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Gestão Agrícola Inteligente — Recomendação de Calda", 15, 26);
    doc.text(`Emissão: ${dataAtual}`, pageWidth - 15, 26, { align: "right" });

    // Linha de acento verde clara
    doc.setFillColor(46, 125, 50);
    doc.rect(0, 40, pageWidth, 2, "F");

    let y = 52;

    // Seção 1: Configurações do Talhão
    doc.setTextColor(27, 77, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("1. Configurações da Área e Equipamento", 15, y);
    y += 5;

    doc.setDrawColor(220, 225, 220);
    doc.setFillColor(248, 250, 248);
    doc.roundedRect(15, y, pageWidth - 30, 26, 3, 3, "FD");

    doc.setTextColor(60, 64, 67);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);

    doc.text(`• Área a Pulverizar: ${areaHa || "0"} ha`, 20, y + 8);
    doc.text(`• Taxa de Aplicação: ${volumePorHectare || "0"} L/ha`, 20, y + 15);
    doc.text(`• Capacidade do Tanque: ${capacidadeTanque || "0"} L`, 20, y + 22);

    doc.text(`• Volume Total de Água: ${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L`, 110, y + 8);
    doc.text(`• Tanques Necessários: ${resultado.numeroTanques} abastecimento(s)`, 110, y + 15);
    if (glebaNome?.trim()) {
        doc.text(`• Gleba / Área: ${glebaNome.trim().slice(0, 34)}`, 110, y + 22);
    }

    y += 34;

    // Seção 2: Tabela de Produtos (suporta mistura de tanque)
    doc.setTextColor(27, 77, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(
        listaProdutos.length > 1
            ? `2. Mistura de Tanque (${listaProdutos.length} produtos)`
            : "2. Receita e Dosagem do Produto",
        15,
        y,
    );
    y += 5;

    // Cabeçalho da Tabela
    doc.setFillColor(27, 77, 62);
    doc.rect(15, y, pageWidth - 30, 8, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("PRODUTO", 20, y + 5.5);
    doc.text("DOSE / HA", 75, y + 5.5);
    doc.text("DOSE / TANQUE CHEIO", 115, y + 5.5);
    doc.text("TOTAL GERAL", 162, y + 5.5);

    y += 8;

    listaProdutos.forEach((prod, idx) => {
        const isEven = idx % 2 === 0;
        const unit = prod.unidade || "L";
        const cobLabel =
            prod.coberturaPct !== undefined && prod.coberturaPct < 100
                ? ` (${prod.coberturaPct}%)`
                : "";
        doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 248);
        doc.rect(15, y, pageWidth - 30, 10, "F");
        doc.setDrawColor(230, 230, 230);
        doc.line(15, y + 10, pageWidth - 15, y + 10);

        doc.setTextColor(40, 40, 40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text(`${prod.nome}${cobLabel}`.slice(0, 28), 20, y + 6.5);

        doc.setFont("helvetica", "normal");
        doc.text(`${prod.dosagemHa} ${unit}/ha`, 75, y + 6.5);
        doc.text(`${prod.porTanqueCheio.toFixed(2)} ${unit}`, 115, y + 6.5);
        doc.text(`${prod.total.toFixed(2)} ${unit}`, 162, y + 6.5);

        y += 10;
    });

    y += 8;

    // Seção 3: Plano de Abastecimento
    doc.setTextColor(27, 77, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("3. Plano de Abastecimento do Tanque", 15, y);
    y += 5;

    const tanquesCheiosCount = resultado.temTanqueFracionado ? resultado.numeroTanques - 1 : resultado.numeroTanques;
    const formatItemTanque = (p: ProdutoPdfCalda, qtd: number) => {
        const cob =
            p.coberturaPct !== undefined && p.coberturaPct < 100
                ? ` [cob. ${p.coberturaPct}%, total ${p.total.toFixed(2)} ${p.unidade || "L"}]`
                : "";
        return `${qtd.toFixed(2)} ${p.unidade || "L"} de ${p.nome}${cob}`;
    };
    const textoCheio = `Adicionar ${capacidadeTanque} L de água + ${listaProdutos
        .map((p) => formatItemTanque(p, p.porTanqueCheio))
        .join(" + ")}`;
    const textoSaideira = `Adicionar ${Math.round(resultado.volumeUltimoTanque)} L de água + ${listaProdutos
        .map((p) => formatItemTanque(p, p.ultimoTanque))
        .join(" + ")}`;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const linhasCheio = tanquesCheiosCount > 0 ? (doc.splitTextToSize(textoCheio, pageWidth - 40) as string[]) : [];
    const linhasSaideira = resultado.temTanqueFracionado ? (doc.splitTextToSize(textoSaideira, pageWidth - 40) as string[]) : [];

    const blocoCheioH = tanquesCheiosCount > 0 ? 8 + linhasCheio.length * 4.5 : 0;
    const blocoSaideiraH = resultado.temTanqueFracionado ? 8 + linhasSaideira.length * 4.5 : 0;
    const planoHeight = Math.max(20, 6 + blocoCheioH + blocoSaideiraH + (blocoCheioH && blocoSaideiraH ? 4 : 0));

    doc.setDrawColor(220, 225, 220);
    doc.setFillColor(248, 250, 248);
    doc.roundedRect(15, y, pageWidth - 30, planoHeight, 3, 3, "FD");

    doc.setTextColor(60, 64, 67);
    let cursorY = y + 7;

    if (tanquesCheiosCount > 0) {
        doc.setFont("helvetica", "bold");
        doc.text(`• ${tanquesCheiosCount} Tanque(s) Cheio(s) de ${capacidadeTanque} L:`, 20, cursorY);
        cursorY += 5.5;
        doc.setFont("helvetica", "normal");
        doc.text(linhasCheio, 20, cursorY);
        cursorY += linhasCheio.length * 4.5 + 3;
    }

    if (resultado.temTanqueFracionado) {
        doc.setFont("helvetica", "bold");
        doc.text(`• 1 Tanque Fracionado (Saideira) de ${Math.round(resultado.volumeUltimoTanque)} L:`, 20, cursorY);
        cursorY += 5.5;
        doc.setFont("helvetica", "normal");
        doc.text(linhasSaideira, 20, cursorY);
    }

    // Rodapé
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(200, 200, 200);
    doc.line(15, pageHeight - 15, pageWidth - 15, pageHeight - 15);

    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text("PULVE GUARD — Gestão Agrícola Inteligente • Documento emitido para controle técnico de pulverização", 15, pageHeight - 9);
    doc.text("Página 1 de 1", pageWidth - 15, pageHeight - 9, { align: "right" });

    doc.save(`PulveGuard_Recomendacao_Calda_${format(new Date(), "dd-MM-yyyy")}.pdf`);
}

export interface DadosPdfRelatorio {
    startDate: Date;
    endDate: Date;
    pulverizacoes: Pulverizacao[];
    culturas: Cultura[];
    diagnosticoIa?: string;
}

export function gerarPdfRelatorio(dados: DadosPdfRelatorio) {
    const { startDate, endDate, pulverizacoes, culturas, diagnosticoIa } = dados;

    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const dataAtual = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
    const periodoTexto = `${format(startDate, "dd/MM/yyyy")} até ${format(endDate, "dd/MM/yyyy")}`;

    // Cabeçalho - Faixa verde escura (#1B4D3E)
    doc.setFillColor(27, 77, 62);
    doc.rect(0, 0, pageWidth, 40, "F");

    // Marca PULVE GUARD
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("PULVE GUARD", 15, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Relatório Gerencial de Operações (${periodoTexto})`, 15, 26);
    doc.text(`Emissão: ${dataAtual}`, pageWidth - 15, 26, { align: "right" });

    // Linha verde clara
    doc.setFillColor(46, 125, 50);
    doc.rect(0, 40, pageWidth, 2, "F");

    // Filtragem das operações
    const inicio = startOfDay(startDate);
    const fim = endOfDay(endDate);
    const operacoes = inicio > fim ? [] : pulverizacoes.filter((i) => {
        const d = parseISO(i.data);
        return d >= inicio && d <= fim;
    });
    const culturasById = new Map(culturas.map((c) => [c.id, c]));

    const total = operacoes.length;
    const concluidas = operacoes.filter((i) => i.concluida).length;
    const pendentes = total - concluidas;
    const taxa = total > 0 ? Math.round((concluidas / total) * 100) : 0;

    let y = 52;

    // Seção 1: Indicadores Principais
    doc.setTextColor(27, 77, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("1. Resumo dos Indicadores Operacionais", 15, y);
    y += 5;

    const boxWidth = (pageWidth - 30 - 15) / 4;
    const kpis = [
        { label: "Total Operações", value: String(total), color: [27, 77, 62] },
        { label: "Concluídas", value: String(concluidas), color: [34, 139, 34] },
        { label: "Pendentes", value: String(pendentes), color: [217, 119, 6] },
        { label: "Taxa Conclusão", value: `${taxa}%`, color: [37, 99, 235] },
    ];

    kpis.forEach((kpi, idx) => {
        const xPos = 15 + idx * (boxWidth + 5);
        doc.setFillColor(248, 250, 248);
        doc.setDrawColor(220, 225, 220);
        doc.roundedRect(xPos, y, boxWidth, 18, 2, 2, "FD");

        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(kpi.label, xPos + 4, y + 5.5);

        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
        doc.text(kpi.value, xPos + 4, y + 14);
    });

    y += 25;

    // Diagnóstico IA (opcional)
    if (diagnosticoIa?.trim()) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        const linhasIa = doc.splitTextToSize(diagnosticoIa.trim(), pageWidth - 38) as string[];
        const boxHeight = Math.max(16, 10 + linhasIa.length * 4.2);

        doc.setFillColor(240, 249, 244);
        doc.setDrawColor(167, 215, 187);
        doc.roundedRect(15, y, pageWidth - 30, boxHeight, 2, 2, "FD");

        doc.setTextColor(27, 77, 62);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text("Diagnóstico Executivo (IA)", 19, y + 6);

        doc.setTextColor(45, 55, 50);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text(linhasIa, 19, y + 11.5);

        y += boxHeight + 7;
    }

    // Seção 2: Desempenho por Cultura
    doc.setTextColor(27, 77, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("2. Desempenho por Cultura", 15, y);
    y += 5;

    // Cabeçalho da Tabela Cultura
    doc.setFillColor(27, 77, 62);
    doc.rect(15, y, pageWidth - 30, 8, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("CULTURA", 20, y + 5.5);
    doc.text("TOTAL", 80, y + 5.5);
    doc.text("CONCLUÍDAS", 115, y + 5.5);
    doc.text("PENDENTES", 150, y + 5.5);
    doc.text("TAXA %", 180, y + 5.5);

    y += 8;

    const mapCulturas = new Map<string, { nome: string; total: number; concluidas: number }>();
    operacoes.forEach((op) => {
        const c = culturasById.get(op.cultura_id);
        const nome = c?.nome || "Outra Cultura";
        if (!mapCulturas.has(op.cultura_id)) mapCulturas.set(op.cultura_id, { nome, total: 0, concluidas: 0 });
        const entry = mapCulturas.get(op.cultura_id)!;
        entry.total++;
        if (op.concluida) entry.concluidas++;
    });

    const listaCulturas = Array.from(mapCulturas.values()).sort((a, b) => b.total - a.total);

    if (listaCulturas.length === 0) {
        doc.setFillColor(255, 255, 255);
        doc.rect(15, y, pageWidth - 30, 8, "F");
        doc.setTextColor(120, 120, 120);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("Nenhuma operação registrada no período selecionado.", 20, y + 5.5);
        y += 8;
    } else {
        listaCulturas.forEach((c, idx) => {
            const isEven = idx % 2 === 0;
            doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 248);
            doc.rect(15, y, pageWidth - 30, 8, "F");
            doc.setDrawColor(235, 235, 235);
            doc.line(15, y + 8, pageWidth - 15, y + 8);

            const pctCultura = c.total > 0 ? Math.round((c.concluidas / c.total) * 100) : 0;

            doc.setTextColor(40, 40, 40);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.5);
            doc.text(c.nome, 20, y + 5.5);

            doc.setFont("helvetica", "normal");
            doc.text(String(c.total), 80, y + 5.5);
            doc.text(String(c.concluidas), 115, y + 5.5);
            doc.text(String(c.total - c.concluidas), 150, y + 5.5);
            doc.text(`${pctCultura}%`, 180, y + 5.5);

            y += 8;
        });
    }

    y += 10;

    // Seção 3: Histórico de Operações
    doc.setTextColor(27, 77, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("3. Histórico Detalhado de Operações", 15, y);
    y += 5;

    // Cabeçalho da Tabela Operações
    doc.setFillColor(27, 77, 62);
    doc.rect(15, y, pageWidth - 30, 8, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("DATA/HORA", 18, y + 5.5);
    doc.text("CULTURA", 50, y + 5.5);
    doc.text("PRODUTO", 90, y + 5.5);
    doc.text("DOSE / CALDA", 135, y + 5.5);
    doc.text("STATUS", 175, y + 5.5);

    y += 8;

    operacoes.forEach((op, idx) => {
        if (y > pageHeight - 22) {
            doc.addPage();
            y = 20;

            doc.setFillColor(27, 77, 62);
            doc.rect(15, y, pageWidth - 30, 8, "F");
            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.5);
            doc.text("DATA/HORA", 18, y + 5.5);
            doc.text("CULTURA", 50, y + 5.5);
            doc.text("PRODUTO", 90, y + 5.5);
            doc.text("DOSE / CALDA", 135, y + 5.5);
            doc.text("STATUS", 175, y + 5.5);
            y += 8;
        }

        const isEven = idx % 2 === 0;
        doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 248);
        doc.rect(15, y, pageWidth - 30, 8, "F");
        doc.setDrawColor(235, 235, 235);
        doc.line(15, y + 8, pageWidth - 15, y + 8);

        const c = culturasById.get(op.cultura_id);
        const dataFmt = `${format(parseISO(op.data), "dd/MM/yy")} ${op.horario.slice(0, 5)}`;
        const doseFmt = `${op.dosagem || "-"} | ${op.volume_calda || "-"}`;

        doc.setTextColor(50, 50, 50);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(dataFmt, 18, y + 5.5);
        doc.text(c?.nome || "Cultura", 50, y + 5.5);
        doc.text(op.produto || "-", 90, y + 5.5);
        doc.text(doseFmt, 135, y + 5.5);

        if (op.concluida) {
            doc.setTextColor(34, 139, 34);
            doc.setFont("helvetica", "bold");
            doc.text("Concluída", 175, y + 5.5);
        } else {
            doc.setTextColor(217, 119, 6);
            doc.setFont("helvetica", "bold");
            doc.text("Pendente", 175, y + 5.5);
        }

        y += 8;
    });

    // Rodapé em todas as páginas geradas
    const totalPages = doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page);
        doc.setDrawColor(200, 200, 200);
        doc.line(15, pageHeight - 15, pageWidth - 15, pageHeight - 15);

        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);
        doc.setFont("helvetica", "normal");
        doc.text("PULVE GUARD — Gestão Agrícola Inteligente • Relatório gerado automaticamente", 15, pageHeight - 9);
        doc.text(`Página ${page} de ${totalPages}`, pageWidth - 15, pageHeight - 9, { align: "right" });
    }

    doc.save(`PulveGuard_Relatorio_Operacoes_${format(startDate, "dd-MM-yyyy")}_a_${format(endDate, "dd-MM-yyyy")}.pdf`);
}
