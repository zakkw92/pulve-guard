# =============================================================================
# INSTÂNCIAS COMPUTE (OCI ALWAYS FREE — 4 OCPUs ARM AMPERE A1 + 24 GB RAM)
# Divididas em:
#   - VM 1 (pulve-app-server): 2 OCPUs, 12 GB RAM, 50 GB Disco
#   - VM 2 (pulve-db-server):  2 OCPUs, 12 GB RAM, 100 GB Disco
# =============================================================================

data "oci_identity_availability_domains" "ads" {
  compartment_id = var.tenancy_ocid
}

# Busca automaticamente a imagem mais recente do Ubuntu 24.04 LTS ARM64 (aarch64)
data "oci_core_images" "ubuntu_arm" {
  compartment_id           = var.compartment_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "24.04"
  shape                    = "VM.Standard.A1.Flex"
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}

# VM 1: Servidor de Aplicação (Frontend Nginx + API Node.js)
resource "oci_core_instance" "pulve_app_vm" {
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[0].name
  compartment_id      = var.compartment_ocid
  display_name        = "pulve-app-server"
  shape               = "VM.Standard.A1.Flex"

  shape_config {
    ocpus         = 2
    memory_in_gbs = 12
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.app_subnet.id
    assign_public_ip = true
    display_name     = "pulve-app-vnic"
    hostname_label   = "pulveapp"
  }

  source_details {
    source_type             = "image"
    source_id               = data.oci_core_images.ubuntu_arm.images[0].id
    boot_volume_size_in_gbs = 50
  }

  metadata = {
    ssh_authorized_keys = var.ssh_public_key
  }
}

# VM 2: Servidor de Banco de Dados Dedicado (PostgreSQL 16)
resource "oci_core_instance" "pulve_db_vm" {
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[0].name
  compartment_id      = var.compartment_ocid
  display_name        = "pulve-db-server"
  shape               = "VM.Standard.A1.Flex"

  shape_config {
    ocpus         = 2
    memory_in_gbs = 12
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.db_subnet.id
    assign_public_ip = true
    display_name     = "pulve-db-vnic"
    hostname_label   = "pulvedb"
  }

  source_details {
    source_type             = "image"
    source_id               = data.oci_core_images.ubuntu_arm.images[0].id
    boot_volume_size_in_gbs = 100
  }

  metadata = {
    ssh_authorized_keys = var.ssh_public_key
  }
}
