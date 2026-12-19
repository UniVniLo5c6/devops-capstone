resource "helm_release" "kube_prometheus_stack" {
  name       = "monitoring"
  repository = "https://prometheus-community.github.io/helm-charts"
  chart      = "kube-prometheus-stack"
  version    = "69.8.2"
  namespace  = kubernetes_namespace.env["monitoring"].metadata[0].name

  wait    = true
  timeout = 600

  # Cấu hình gọn nhẹ cho môi trường local/WSL (7.8 GB RAM)
  values = [
    <<-YAML
    alertmanager:
      enabled: false
    kubeEtcd:
      enabled: false
    kubeControllerManager:
      enabled: false
    kubeScheduler:
      enabled: false
    grafana:
      adminPassword: "admin"
      ingress:
        enabled: true
        ingressClassName: nginx
        hosts:
          - grafana.localtest.me
      resources:
        requests:
          cpu: 50m
          memory: 128Mi
        limits:
          cpu: 250m
          memory: 256Mi
    prometheus:
      ingress:
        enabled: true
        ingressClassName: nginx
        hosts:
          - prometheus.localtest.me
      prometheusSpec:
        retention: 2d
        resources:
          requests:
            cpu: 100m
            memory: 256Mi
          limits:
            cpu: 500m
            memory: 512Mi
        # Tự động quét mọi Pod có annotation prometheus.io/scrape="true" (backend dev & prod)
        additionalScrapeConfigs:
          - job_name: 'taskflow-pods'
            kubernetes_sd_configs:
              - role: pod
            relabel_configs:
              - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
                action: keep
                regex: "true"
              - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
                action: replace
                target_label: __metrics_path__
                regex: (.+)
              - source_labels: [__address__, __meta_kubernetes_pod_annotation_prometheus_io_port]
                action: replace
                regex: ([^:]+)(?::\d+)?;(\d+)
                replacement: $1:$2
                target_label: __address__
              - source_labels: [__meta_kubernetes_namespace]
                target_label: namespace
              - source_labels: [__meta_kubernetes_pod_name]
                target_label: pod
    YAML
  ]

  depends_on = [
    kubernetes_namespace.env,
    helm_release.ingress_nginx,
  ]
}
