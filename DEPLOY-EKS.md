# Part 2: Deploy to EKS with RDS MySQL

    Git push -> Jenkins -> test, build -> ECR -> EKS (2 pods) -> RDS MySQL (private)
                                                  ^ load balancer (internet)

Region ap-southeast-2, account 216096906791. Infrastructure is created with Terraform. Do the steps in this order:
build the infrastructure BEFORE you push the new Jenkinsfile.

## Cost warning
This is not free. The EKS control plane alone is $0.10/hour, and 2 nodes, a NAT gateway,
a load balancer and RDS are extra. Destroy it when you are finished (see Clean up).

## 1. Install tools on your computer
Terraform (1.9+), AWS CLI v2 and kubectl. Run `aws configure` with an admin user,
then check with `aws sts get-caller-identity`.

The ECR repository `todo-app` and the Jenkins server already exist, so Terraform
does not manage them.

## 2. Create the infrastructure (about 20-30 minutes)
Find the Jenkins role name: EC2 -> Jenkins instance -> "IAM Role".

    cd infra/terraform
    copy terraform.tfvars.example terraform.tfvars     # then put your role name in it
    terraform init
    terraform plan
    terraform apply                                    # type yes

This creates the VPC, EKS cluster, 2 nodes, private RDS MySQL and Jenkins access.

State: `terraform.tfstate` stays on your computer. It contains the database password,
so never commit or share it, and do not delete it (Terraform needs it to destroy).
Commit `.terraform.lock.hcl`.

## 3. Connect kubectl and create the database secret (PowerShell)
Still in infra/terraform:

    aws eks update-kubeconfig --region ap-southeast-2 --name todo-cluster
    kubectl get nodes
    kubectl apply -f ../../k8s/namespace.yaml
    $dbHost = terraform output -raw db_host
    $dbPass = terraform output -raw db_password
    kubectl -n todo create secret generic todo-db --from-literal="DB_HOST=$dbHost" --from-literal="DB_USER=todoadmin" --from-literal="DB_PASSWORD=$dbPass" --from-literal="DB_NAME=todos"

On the Jenkins server, install kubectl system-wide (/usr/local/bin):
https://docs.aws.amazon.com/eks/latest/userguide/install-kubectl.html

## 4. Update your Git repo
In your local repo: replace the `server` folder (this removes the MongoDB code),
copy in `k8s`, `infra`, `Jenkinsfile`, `docker-compose.yml` and this file. Then:

    git add -A
    git status            # make sure no .env file is listed
    git commit -m "Part 2: MySQL and EKS deployment"
    git push

## 5. Open the app
    kubectl -n todo get pods
    kubectl -n todo get service todo-app
Open `http://<EXTERNAL-IP>`. The address can take a few minutes to start working.

The app has no login and uses plain HTTP. To limit it to your IP, add under `spec:`
in k8s/service.yaml:  `loadBalancerSourceRanges: ["YOUR_IP/32"]`

## Troubleshooting
| Symptom | Check |
|---|---|
| `kubectl: not found` in Jenkins | Step 3 (install kubectl) |
| `Unauthorized` or `Forbidden` in Jenkins | `jenkins_role_name` in terraform.tfvars |
| Rollout times out | `kubectl -n todo get pods` then `kubectl -n todo logs deploy/todo-app` |
| `ETIMEDOUT` in logs | RDS security group must allow 3306 from the cluster security group |
| `ER_ACCESS_DENIED_ERROR` | Wrong password in secret `todo-db` |
| `CreateContainerConfigError` | Secret `todo-db` is missing (step 3) |

Roll back: `kubectl -n todo rollout undo deployment/todo-app`

## Local development
`docker compose up --build`, then http://localhost:5000
(old MongoDB Atlas tasks are not copied to MySQL)

## Clean up
Delete the load balancer FIRST (Terraform does not know about it), wait about 2 minutes,
then destroy. This deletes the database and all tasks.

    kubectl -n todo delete service todo-app
    cd infra/terraform
    terraform destroy
