# TaskFlow — DevOps Capstone Project

Ứng dụng mẫu **TaskFlow** (Frontend Nginx + Backend Node.js/Express + PostgreSQL) được thiết kế chuyên biệt để thực hành đồ án DevOps End-to-End (Docker, Terraform, Ansible, GitHub Actions, Jenkins, Kind, Helm, ArgoCD, Prometheus/Grafana).

## Cấu trúc hiện tại (Giai đoạn 1 — App & Docker)

```text
devops-capstone/
├── app/
│   ├── backend/         # Node.js Express API (/api/tasks, /health, /ready, /metrics)
│   └── frontend/        # Giao diện web + Nginx reverse proxy (/api -> backend:3000)
└── docker-compose.yml   # Chạy toàn bộ stack tại local
```

## Chạy thử bằng Docker Compose

```bash
docker compose up --build
```

Sau khi khởi động:
- Frontend: http://localhost:8080
- Backend Health (Liveness): http://localhost:3000/health
- Backend Ready (Readiness): http://localhost:3000/ready
- Prometheus Metrics: http://localhost:3000/metrics

## Chạy Unit Test (Backend)

```bash
cd app/backend
npm install
npm test
```
