output "cluster_name" {
  value = aws_eks_cluster.main.name
}

output "db_host" {
  value = aws_db_instance.main.address
}

output "db_password" {
  value     = random_password.db.result
  sensitive = true
}
