variable "region" {
  type    = string
  default = "ap-southeast-2"
}

variable "cluster_name" {
  type    = string
  default = "todo-cluster" # must match EKS_CLUSTER in the Jenkinsfile
}

variable "kubernetes_version" {
  type    = string
  default = "1.36"
}

variable "jenkins_role_name" {
  type        = string
  description = "Name (not ARN) of the IAM role attached to the Jenkins EC2 server"
}
