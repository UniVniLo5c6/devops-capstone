variable "cluster_name" {
  description = "Tên cụm Kind Kubernetes"
  type        = string
  default     = "taskflow-cluster"
}

variable "node_image" {
  description = "Docker image của Kind node (quyết định phiên bản Kubernetes)"
  type        = string
  default     = "kindest/node:v1.32.2"
}

variable "http_host_port" {
  description = "Port trên máy host map vào cổng 80 của Ingress NGINX"
  type        = number
  default     = 8080
}

variable "https_host_port" {
  description = "Port trên máy host map vào cổng 443 của Ingress NGINX"
  type        = number
  default     = 8443
}
