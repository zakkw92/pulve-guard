# =============================================================================
# REDE VIRTUAL (VCN), SUBNETS E SECURITY LISTS (FIREWALL DE REDE OCI)
# =============================================================================

resource "oci_core_vcn" "pulve_vcn" {
  compartment_id = var.compartment_ocid
  cidr_blocks    = ["10.0.0.0/16"]
  display_name   = "pulve-guard-vcn"
  dns_label      = "pulvevcn"
}

resource "oci_core_internet_gateway" "pulve_igw" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.pulve_vcn.id
  display_name   = "pulve-guard-igw"
  enabled        = true
}

resource "oci_core_route_table" "pulve_public_rt" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.pulve_vcn.id
  display_name   = "pulve-guard-public-rt"

  route_rules {
    network_entity_id = oci_core_internet_gateway.pulve_igw.id
    destination       = "0.0.0.0/0"
    destination_type  = "CIDR_BLOCK"
  }
}

# Security List da Camada de Aplicação (Nginx + API)
resource "oci_core_security_list" "app_sec_list" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.pulve_vcn.id
  display_name   = "pulve-app-security-list"

  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # HTTP (80) e HTTPS (443) públicos
  ingress_security_rules {
    protocol = "6" # TCP
    source   = "0.0.0.0/0"
    tcp_options {
      min = 80
      max = 80
    }
  }

  ingress_security_rules {
    protocol = "6" # TCP
    source   = "0.0.0.0/0"
    tcp_options {
      min = 443
      max = 443
    }
  }

  # SSH (22) restrito ao admin_cidr (Ansible)
  ingress_security_rules {
    protocol = "6"
    source   = var.admin_cidr
    tcp_options {
      min = 22
      max = 22
    }
  }
}

# Security List da Camada de Banco de Dados (PostgreSQL 16 Isolado)
resource "oci_core_security_list" "db_sec_list" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.pulve_vcn.id
  display_name   = "pulve-db-security-list"

  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # PostgreSQL (5432) ACEITA CONEXÕES EXCLUSIVAMENTE DA SUBNET DA APLICAÇÃO (10.0.1.0/24)
  ingress_security_rules {
    protocol = "6" # TCP
    source   = "10.0.1.0/24"
    tcp_options {
      min = 5432
      max = 5432
    }
  }

  # SSH (22) para provisionamento via Ansible
  ingress_security_rules {
    protocol = "6"
    source   = var.admin_cidr
    tcp_options {
      min = 22
      max = 22
    }
  }
}

# Subnet 1: Camada de Aplicação (10.0.1.0/24)
resource "oci_core_subnet" "app_subnet" {
  compartment_id             = var.compartment_ocid
  vcn_id                     = oci_core_vcn.pulve_vcn.id
  cidr_block                 = "10.0.1.0/24"
  display_name               = "pulve-app-subnet"
  dns_label                  = "appsubnet"
  route_table_id             = oci_core_route_table.pulve_public_rt.id
  security_list_ids          = [oci_core_security_list.app_sec_list.id]
  prohibit_public_ip_on_vnic = false
}

# Subnet 2: Camada de Banco de Dados (10.0.2.0/24)
resource "oci_core_subnet" "db_subnet" {
  compartment_id             = var.compartment_ocid
  vcn_id                     = oci_core_vcn.pulve_vcn.id
  cidr_block                 = "10.0.2.0/24"
  display_name               = "pulve-db-subnet"
  dns_label                  = "dbsubnet"
  route_table_id             = oci_core_route_table.pulve_public_rt.id
  security_list_ids          = [oci_core_security_list.db_sec_list.id]
  prohibit_public_ip_on_vnic = false
}
