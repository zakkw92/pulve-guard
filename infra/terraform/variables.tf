variable "tenancy_ocid" {
  description = "OCID da Tenancy na Oracle Cloud"
  type        = string
}

variable "user_ocid" {
  description = "OCID do Usuário IAM na Oracle Cloud"
  type        = string
}

variable "fingerprint" {
  description = "Fingerprint da chave de API da OCI"
  type        = string
}

variable "private_key_path" {
  description = "Caminho para o arquivo .pem da chave privada da API OCI"
  type        = string
}

variable "compartment_ocid" {
  description = "OCID do Compartment onde os recursos do Pulve Guard serão criados"
  type        = string
}

variable "region" {
  description = "Região da OCI (Padrão: sa-saopaulo-1 - Vinhedo, Brasil)"
  type        = string
  default     = "sa-saopaulo-1"
}

variable "ssh_public_key" {
  description = "Chave pública SSH (ed25519/rsa) para acesso do Ansible às VMs"
  type        = string
}

variable "admin_cidr" {
  description = "CIDR autorizado para acesso SSH na porta 22 (Ex: seu IP público/32)"
  type        = string
  default     = "0.0.0.0/0"
}

variable "alert_email" {
  description = "E-mail para receber alerta imediato caso o orçamento ultrapasse R$ 1,00"
  type        = string
}
