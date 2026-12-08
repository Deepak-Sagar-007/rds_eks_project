pipeline {
    agent any

    environment {
        AWS_REGION     = 'ap-southeast-2'
        AWS_ACCOUNT_ID = '216096906791'
        ECR_REPO       = 'todo-app'
        EKS_CLUSTER    = 'todo-cluster'
        KUBECONFIG     = "${WORKSPACE}/.kubeconfig"
        ECR_REGISTRY   = "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
        IMAGE          = "${ECR_REGISTRY}/${ECR_REPO}"
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    triggers {
        githubPush()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()}"
                }
            }
        }

        stage('Test') {
            steps {
                // Runs inside a Node container, so Jenkins does not need Node installed
                sh 'docker build -f Dockerfile.test -t todo-app-test:$BUILD_NUMBER .'
                sh 'docker run --rm todo-app-test:$BUILD_NUMBER'
            }
        }

        stage('Build image') {
            steps {
                sh 'docker build --provenance=false -t $IMAGE:$IMAGE_TAG .'
            }
        }

        stage('Push to ECR') {
            steps {
                sh 'aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REGISTRY'
                sh 'docker push $IMAGE:$IMAGE_TAG'
            }
        }

        stage('Deploy to EKS') {
            steps {
                sh 'aws eks update-kubeconfig --region $AWS_REGION --name $EKS_CLUSTER'
                sh 'sed "s|IMAGE_PLACEHOLDER|$IMAGE:$IMAGE_TAG|" k8s/deployment.yaml | kubectl apply -f -'
                sh 'kubectl apply -f k8s/service.yaml'
                sh 'kubectl -n todo rollout status deployment/todo-app --timeout=180s'
            }
        }
    }

    post {
        success {
            echo "Deployed ${env.IMAGE}:${env.IMAGE_TAG}"
        }
        always {
            sh 'docker rmi todo-app-test:$BUILD_NUMBER $IMAGE:$IMAGE_TAG || true'
            sh 'docker logout $ECR_REGISTRY || true'
            sh 'rm -f "$KUBECONFIG"'
        }
    }
}
