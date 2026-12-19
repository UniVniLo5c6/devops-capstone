locals {
  namespaces = toset([
    "dev",
    "prod",
    "argocd",
    "monitoring",
  ])
}

resource "kubernetes_namespace" "env" {
  for_each = local.namespaces

  metadata {
    name = each.value
    labels = {
      managed-by = "terraform"
      project    = "taskflow"
    }
  }

  depends_on = [kind_cluster.default]
}
