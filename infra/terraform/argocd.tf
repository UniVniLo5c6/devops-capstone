resource "helm_release" "argocd" {
  name       = "argocd"
  repository = "https://argoproj.github.io/argo-helm"
  chart      = "argo-cd"
  version    = "7.8.23"
  namespace  = kubernetes_namespace.env["argocd"].metadata[0].name

  wait    = true
  timeout = 420

  # Cấu hình gọn nhẹ phù hợp máy cá nhân (tắt HA, bật insecure để truy cập HTTP nội bộ dễ dàng)
  values = [
    <<-YAML
    configs:
      params:
        server.insecure: true
    dex:
      enabled: false
    notifications:
      enabled: false
    applicationSet:
      replicas: 1
    controller:
      replicas: 1
    repoServer:
      replicas: 1
    server:
      replicas: 1
      ingress:
        enabled: true
        ingressClassName: nginx
        hostname: argocd.localtest.me
    YAML
  ]

  depends_on = [
    kubernetes_namespace.env,
    helm_release.ingress_nginx,
  ]
}
