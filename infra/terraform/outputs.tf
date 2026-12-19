output "cluster_name" {
  description = "Tên cụm Kind Kubernetes đã tạo"
  value       = kind_cluster.default.name
}

output "kubeconfig_path" {
  description = "Đường dẫn kubeconfig cho kubectl"
  value       = kind_cluster.default.kubeconfig_path
}

output "argocd_url" {
  description = "URL giao diện ArgoCD (localtest.me tự trỏ về 127.0.0.1)"
  value       = "http://argocd.localtest.me:${var.http_host_port}"
}

output "grafana_url" {
  description = "URL giao diện Grafana (user: admin / pass: admin)"
  value       = "http://grafana.localtest.me:${var.http_host_port}"
}

output "prometheus_url" {
  description = "URL giao diện Prometheus"
  value       = "http://prometheus.localtest.me:${var.http_host_port}"
}

output "argocd_get_password_cmd" {
  description = "Lệnh lấy mật khẩu đăng nhập admin ban đầu của ArgoCD"
  value       = "kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d; echo"
}
