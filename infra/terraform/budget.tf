# =============================================================================
# CONTROLE DE CUSTOS AUTOMÁTICO (OCI BUDGET + ALERTA EM R$ 1,00)
# Garante que nenhum recurso saia do Always Free sem aviso imediato
# =============================================================================

resource "oci_budget_budget" "pulve_zero_cost_budget" {
  compartment_id = var.tenancy_ocid
  amount         = 1
  reset_period   = "MONTHLY"
  display_name   = "pulve-guard-zero-cost-budget"
  description    = "Trava de orçamento Always Free para o projeto Pulve Guard"
  target_type    = "COMPARTMENT"
  targets        = [var.compartment_ocid]
}

resource "oci_budget_alert_rule" "pulve_zero_cost_alert" {
  budget_id      = oci_budget_budget.pulve_zero_cost_budget.id
  type           = "ACTUAL"
  threshold      = 50
  threshold_type = "PERCENTAGE"
  display_name   = "alerta-custo-pulve-guard"
  message        = "Atenção: Foi detectada cobrança acima de R$ 0,50 no compartment do Pulve Guard na OCI."
  recipients     = var.alert_email
}
