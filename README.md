# TaskFlow — End-to-End DevOps & GitOps Platform

Đồ án DevOps hoàn chỉnh mô phỏng quy trình xây dựng, kiểm thử, đóng gói, triển khai tự động (CI/CD + GitOps), quản lý hạ tầng bằng code (IaC), cấu hình máy chủ tự động và giám sát hệ thống cho ứng dụng microservices **TaskFlow** (Frontend Nginx + Backend Node.js/Express + PostgreSQL).

---

## Kiến trúc tổng thể

```text
[Developer git push]
        │
        ▼
[CI: GitHub Actions / Jenkins]
  ├─ Backend Unit Tests (node --test)
  ├─ Helm Chart Lint (dev & prod)
  ├─ Multi-stage Docker Build (non-root)
  ├─ Security Vulnerability Scan (Trivy)
  ├─ Push Images to GitHub Container Registry (GHCR)
  └─ Auto-update image tag in deploy/helm/taskflow/values-dev.yaml
        │
        ▼
[CD / GitOps: ArgoCD]
  ├─ taskflow-dev  (Auto-Sync + Prune + Self-Heal)  ──► dev.taskflow.localtest.me:8080
  └─ taskflow-prod (Manual Sync approval, 2 replicas) ─► prod.taskflow.localtest.me:8080
        │
        ▼
[Infrastructure & Observability]
  ├─ Terraform ──► Kind K8s Cluster (control-plane + worker), Namespaces, Ingress NGINX, ArgoCD, Prometheus & Grafana
  ├─ Ansible   ──► Automated Linux Server Hardening & Nginx Provisioning (Idempotent Roles)
  └─ Monitoring ─► Prometheus scraping /metrics + Grafana Dashboards
```

---

## Tech Stack & Vai trò từng công cụ

| Nhóm | Công cụ | Vai trò trong dự án |
|---|---|---|
| **Application** | Node.js (Express), Nginx, PostgreSQL | Ứng dụng TaskFlow có `/health`, `/ready`, `/metrics` và Graceful Shutdown (`SIGTERM`) |
| **Containerization** | Docker, Docker Compose | Multi-stage `Dockerfile`, chạy bằng non-root user, healthcheck |
| **Infrastructure as Code** | Terraform | Tự động dựng cụm Kind K8s, Namespaces (`dev`, `prod`, `argocd`, `monitoring`), Ingress NGINX, ArgoCD và Monitoring Stack |
| **Kubernetes & Packaging** | Kind, Helm | Quản lý Deployment, Service, Ingress, ConfigMap, Secret, PVC, Probes & Resource Limits |
| **CI & DevSecOps** | GitHub Actions, Jenkins, Trivy | Tự động test, lint Helm, build image, quét lỗ hổng `HIGH/CRITICAL`, đẩy lên GHCR và cập nhật GitOps repo |
| **CD / GitOps** | ArgoCD | Đồng bộ declarative từ Git vào K8s, tách biệt `dev` (Auto-Sync + Self-Heal) và `prod` (Manual Sync) |
| **Configuration Management** | Ansible | Tự động cấu hình & hardening SSH nhiều máy chủ Ubuntu cùng lúc bằng Roles & Jinja2 templates |
| **Observability** | Prometheus, Grafana | Tự động scrape metrics từ các pod backend (`taskflow_http_requests_total`, latency, CPU/RAM) |

---

## Cấu trúc thư mục

```text
devops-capstone/
├── .github/workflows/ci-cd.yml   # GitHub Actions CI/CD + Trivy + GitOps auto-update
├── Jenkinsfile                   # Jenkins Declarative Pipeline tương đương
├── docker-compose.yml            # Chạy ứng dụng nhanh tại local
├── app/
│   ├── backend/                  # Node.js API + Prometheus metrics + Unit tests + Multi-stage Dockerfile
│   └── frontend/                 # Web UI + Nginx reverse proxy + Non-root Dockerfile
├── deploy/
│   ├── helm/taskflow/            # Helm Chart (values-dev.yaml, values-prod.yaml, templates/)
│   └── argocd/                   # ArgoCD Application manifests (dev & prod)
└── infra/
    ├── terraform/                # Kind cluster + Namespaces + Ingress + ArgoCD + Prometheus/Grafana
    ├── ansible/                  # Inventory, Roles (common, webserver), Playbook & Docker SSH lab
    └── jenkins/                  # Docker Compose để chạy Jenkins cục bộ khi cần
```

---

## Hướng dẫn chạy từng giai đoạn

### 1. Chạy ứng dụng bằng Docker Compose (Local Dev)
```bash
docker compose up --build
# Frontend: http://localhost:8080 | Health: http://localhost:3000/health | Metrics: http://localhost:3000/metrics
docker compose down
```

### 2. Dựng hạ tầng Kubernetes + Ingress + ArgoCD + Monitoring bằng Terraform
```bash
cd infra/terraform
terraform init
terraform apply
```
Sau khi hoàn tất:
- **ArgoCD:** http://argocd.localtest.me:8080 *(user: `admin`, lấy password bằng lệnh output của Terraform)*
- **Grafana:** http://grafana.localtest.me:8080 *(user: `admin` / pass: `admin`)*
- **Prometheus:** http://prometheus.localtest.me:8080

### 3. Triển khai GitOps với ArgoCD (`dev` & `prod`)
```bash
kubectl apply -f deploy/argocd/app-dev.yaml
kubectl apply -f deploy/argocd/app-prod.yaml
```
- **Dev (Auto-Sync):** http://dev.taskflow.localtest.me:8080
- **Prod (Manual Sync trên ArgoCD UI):** http://prod.taskflow.localtest.me:8080

### 4. Thực hành Ansible Configuration Management
```bash
cd infra/ansible/lab && docker compose up -d --build
cd ..
ansible all -m ping
ansible-playbook playbooks/site.yml
# Mở http://localhost:8091 (web-server-1) và http://localhost:8092 (web-server-2)
cd lab && docker compose down
```

### 5. Dọn dẹp toàn bộ hạ tầng sau khi demo
```bash
cd infra/terraform
terraform destroy
```

---

## Điểm nhấn kỹ thuật (Highlights for Interview)
- **Container Security & Optimization:** Multi-stage build, non-root user (`node` & `nginx-unprivileged`), `.dockerignore`, và quét lỗ hổng ảnh bằng **Trivy**.
- **Production-ready Kubernetes:** Tách biệt `livenessProbe` (`/health`) và `readinessProbe` (`/ready` kiểm tra kết nối PostgreSQL), xử lý **Graceful Shutdown** (`SIGTERM`), giới hạn `requests/limits` và tách biệt môi trường theo Namespace.
- **GitOps Best Practices:** Phân tách rõ chính sách deploy giữa `dev` (Auto-Sync + Self-Heal + Prune) và `prod` (Manual Sync approval), tránh CI phải giữ quyền admin trực tiếp vào Kubernetes cluster.
- **Idempotent Automation:** Cả Terraform và Ansible đều đảm bảo tính bất biến/idempotent — chạy lại nhiều lần không gây sai lệch trạng thái hệ thống.
