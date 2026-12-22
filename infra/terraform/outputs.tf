output "app_vm_public_ip" {
  description = "IP Público da VM de Aplicação (Site + API)"
  value       = oci_core_instance.pulve_app_vm.public_ip
}

output "app_vm_private_ip" {
  description = "IP Privado da VM de Aplicação"
  value       = oci_core_instance.pulve_app_vm.private_ip
}

output "db_vm_public_ip" {
  description = "IP Público da VM de Banco (Apenas para SSH do Ansible)"
  value       = oci_core_instance.pulve_db_vm.public_ip
}

output "db_vm_private_ip" {
  description = "IP Privado da VM de Banco (Usado pela API na porta 5432)"
  value       = oci_core_instance.pulve_db_vm.private_ip
}

# Gera automaticamente o inventário do Ansible após o `terraform apply`
resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content  = <<-EOT
    [app]
    pulve-app ansible_host=${oci_core_instance.pulve_app_vm.public_ip} ansible_user=ubuntu private_ip=${oci_core_instance.pulve_app_vm.private_ip}

    [db]
    pulve-db ansible_host=${oci_core_instance.pulve_db_vm.public_ip} ansible_user=ubuntu private_ip=${oci_core_instance.pulve_db_vm.private_ip}

    [all:vars]
    ansible_python_interpreter=/usr/bin/python3
    db_private_ip=${oci_core_instance.pulve_db_vm.private_ip}
    app_private_ip=${oci_core_instance.pulve_app_vm.private_ip}
  EOT
}
