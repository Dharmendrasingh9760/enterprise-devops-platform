# Enterprise DevOps Platform – Complete Setup Guide

Complete step-by-step guide to deploy this project on a fresh Ubuntu EC2 server.

## 1. Project Architecture

Technologies used:

- AWS EC2
- AWS CLI
- Docker
- Amazon ECR
- Amazon EKS
- Kubernetes
- kubectl
- eksctl
- Helm
- Apache Kafka
- Strimzi Kafka Operator
- EBS CSI Driver
- FastAPI
- React
- Nginx
- Python 3
- Git

## 2. Prerequisites

Create a new Ubuntu EC2 instance.

Recommended management server:

| Component | Requirement |
|---|---|
| OS | Ubuntu 24.04 LTS |
| Instance type | t3.large recommended |
| Storage | 30 GB or more |
| RAM | 8 GB recommended |
| Architecture | x86_64 |
| Security | SSH access |

AWS requirements:

- AWS account
- IAM permissions for EKS, EC2, IAM, ECR, CloudFormation and networking
- IAM permissions to create EKS clusters and managed node groups
- IAM permissions to configure EBS CSI driver
- EC2 instance IAM role for AWS CLI operations

**Important:** EC2 management server ka IAM role aur EKS worker node ka IAM role alag responsibilities rakhte hain. EKS create karne ke liye required permissions management server ko milni chahiye.

## 3. Update Ubuntu Server

Login to new EC2:

```bash
ssh -i your-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

Switch to root if required:

```bash
sudo -i
```

Update packages:

```bash
apt update
apt upgrade -y
```

Install basic dependencies:

```bash
apt install -y \
  curl \
  wget \
  git \
  unzip \
  zip \
  jq \
  vim \
  nano \
  ca-certificates \
  gnupg \
  lsb-release \
  apt-transport-https \
  software-properties-common \
  build-essential
```

Verify:

```bash
git --version
curl --version
jq --version
```

## 4. Install AWS CLI v2

Download AWS CLI:

```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" \
  -o "awscliv2.zip"
```

Extract:

```bash
unzip awscliv2.zip
```

Install:

```bash
./aws/install
```

Verify:

```bash
aws --version
```

Configure AWS credentials only if using IAM user credentials:

```bash
aws configure
```

Enter:

```text
AWS Access Key ID
AWS Secret Access Key
Default region: ap-south-1
Default output format: json
```

Recommended: Use an attached EC2 IAM role instead of storing long-lived access keys.

Verify identity:

```bash
aws sts get-caller-identity
```

Verify region:

```bash
aws configure get region
```

## 5. Install Docker

Install Docker Engine:

```bash
apt update

apt install -y docker.io
```

Enable Docker:

```bash
systemctl enable docker
systemctl start docker
```

Check status:

```bash
systemctl status docker --no-pager
```

Verify:

```bash
docker --version
docker info
```

Test Docker:

```bash
docker run hello-world
```

## 6. Install kubectl

Download Kubernetes client v1.37:

```bash
curl -LO "https://dl.k8s.io/release/v1.37.0/bin/linux/amd64/kubectl"
```

Install:

```bash
install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
```

Verify:

```bash
kubectl version --client
```

## 7. Install eksctl

Download eksctl:

```bash
ARCH=amd64

PLATFORM=$(uname -s)_$ARCH

curl -sLO "https://github.com/eksctl-io/eksctl/releases/download/v0.234.0/eksctl_${PLATFORM}.tar.gz"
```

Extract:

```bash
tar -xzf eksctl_${PLATFORM}.tar.gz
```

Install:

```bash
install -m 0755 eksctl /usr/local/bin/eksctl
```

Verify:

```bash
eksctl version
```

## 8. Install Helm

Install Helm using the official installation script:

```bash
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

Verify:

```bash
helm version
```

## 9. Install Python and Node.js

Install Python:

```bash
apt install -y python3 python3-pip python3-venv
```

Verify:

```bash
python3 --version
pip3 --version
```

Install Node.js 20:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -

apt install -y nodejs
```

Verify:

```bash
node --version
npm --version
```

## 10. Clone GitHub Repository

```bash
mkdir -p /opt/projects

cd /opt/projects

git clone https://github.com/Dharmendrasingh9760/enterprise-devops-platform.git

cd enterprise-devops-platform
```

Verify files:

```bash
ls -la
```

## 11. Create EKS Cluster

Set AWS region:

```bash
export AWS_REGION=ap-south-1
```

Create EKS cluster:

```bash
eksctl create cluster \
  --name enterprise-devops-eks \
  --region ap-south-1 \
  --version 1.37 \
  --nodegroup-name enterprise-workers \
  --node-type t3.large \
  --nodes 1 \
  --nodes-min 1 \
  --nodes-max 1 \
  --managed \
  --node-volume-size 30 \
  --vpc-nat-mode Disable
```

This operation can take several minutes.

Configure kubectl:

```bash
aws eks update-kubeconfig \
  --region ap-south-1 \
  --name enterprise-devops-eks
```

Verify:

```bash
kubectl get nodes

kubectl get pods -A
```

## 12. Configure EBS CSI Driver

Associate OIDC:

```bash
eksctl utils associate-iam-oidc-provider \
  --cluster enterprise-devops-eks \
  --region ap-south-1 \
  --approve
```

Create IAM service account:

```bash
eksctl create iamserviceaccount \
  --name ebs-csi-controller-sa \
  --namespace kube-system \
  --cluster enterprise-devops-eks \
  --region ap-south-1 \
  --role-name AmazonEKS_EBS_CSI_DriverRole \
  --attach-policy-arn arn:aws:iam::aws:policy/service-role/AmazonEKS_EBS_CSI_DriverPolicy \
  --approve
```

Install addon:

```bash
eksctl create addon \
  --name aws-ebs-csi-driver \
  --cluster enterprise-devops-eks \
  --region ap-south-1 \
  --force
```

Verify:

```bash
kubectl get pods -n kube-system
```

## 13. Configure GP3 StorageClass

Apply the project configuration:

```bash
kubectl apply -f gp3-storageclass.yaml
```

Verify:

```bash
kubectl get storageclass
```

Expected StorageClass:

```text
gp3
```

## 14. Install Strimzi Kafka Operator

Create namespace:

```bash
kubectl create namespace kafka
```

Install Strimzi:

```bash
helm install strimzi-cluster-operator \
  oci://quay.io/strimzi-helm/strimzi-kafka-operator \
  --version 1.3.1 \
  --namespace kafka
```

Verify:

```bash
kubectl get pods -n kafka

kubectl get crds | grep kafka
```

## 15. Create Kafka Cluster

Apply Kafka cluster:

```bash
kubectl apply -f kafka-cluster.yaml -n kafka
```

Check:

```bash
kubectl get kafka -n kafka

kubectl get kafkanodepool -n kafka

kubectl get pods -n kafka

kubectl get pvc -n kafka
```

Wait until Kafka is Ready.

## 16. Create Kafka Topic

Apply topic:

```bash
kubectl apply -f kafka-topic.yaml
```

Verify:

```bash
kubectl get kafkatopic -n kafka
```

Topic:

```text
orders
```

Kafka bootstrap address:

```text
enterprise-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092
```

## 17. Create ECR Repositories

Set AWS account ID:

```bash
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

export AWS_REGION=ap-south-1
```

Create repositories:

```bash
aws ecr create-repository \
  --repository-name enterprise-backend \
  --region $AWS_REGION

aws ecr create-repository \
  --repository-name enterprise-consumer \
  --region $AWS_REGION

aws ecr create-repository \
  --repository-name enterprise-frontend \
  --region $AWS_REGION
```

If a repository already exists, continue without recreating it.

Login to ECR:

```bash
aws ecr get-login-password --region $AWS_REGION | docker login \
  --username AWS \
  --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com
```

## 18. Build and Push Backend Image

Build:

```bash
docker build \
  -t enterprise-backend:latest \
  ./backend
```

Tag:

```bash
docker tag enterprise-backend:latest \
  $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/enterprise-backend:latest
```

Push:

```bash
docker push \
  $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/enterprise-backend:latest
```

## 19. Build and Push Consumer Image

Build:

```bash
docker build \
  -t enterprise-consumer:latest \
  ./consumer
```

Tag:

```bash
docker tag enterprise-consumer:latest \
  $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/enterprise-consumer:latest
```

Push:

```bash
docker push \
  $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/enterprise-consumer:latest
```

## 20. Build and Push Frontend Image

Build:

```bash
docker build \
  -t enterprise-frontend:latest \
  ./frontend
```

Tag:

```bash
docker tag enterprise-frontend:latest \
  $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/enterprise-frontend:latest
```

Push:

```bash
docker push \
  $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/enterprise-frontend:latest
```

## 21. Deploy Application to Kubernetes

Create application namespace:

```bash
kubectl create namespace enterprise
```

Deploy backend and consumer:

```bash
kubectl apply -f app-deployment.yaml
```

Deploy frontend:

```bash
kubectl apply -f frontend-deployment.yaml
```

Verify:

```bash
kubectl get deployments -n enterprise

kubectl get pods -n enterprise

kubectl get svc -n enterprise
```

## 22. Verify Application

Check backend:

```bash
kubectl get pods -n enterprise
```

Port-forward:

```bash
kubectl port-forward svc/enterprise-backend 8000:8000 -n enterprise
```

In another terminal:

```bash
curl http://localhost:8000/health
```

Expected:

```json
{
  "status": "healthy"
}
```

Test order API:

```bash
curl -X POST http://localhost:8000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "ORD-1001",
    "product": "Laptop",
    "amount": 55000
  }'
```

Check consumer:

```bash
kubectl logs -n enterprise \
  -l app=enterprise-consumer \
  --all-pods=true \
  --prefix=true \
  --tail=100
```

Consumer should receive the order event.

## 23. Access Frontend

Get frontend service:

```bash
kubectl get svc enterprise-frontend -n enterprise
```

If LoadBalancer provisioning succeeds, get its hostname:

```bash
kubectl get svc enterprise-frontend -n enterprise \
  -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'
```

Open the hostname in a browser using HTTP:

```text
http://YOUR_LOAD_BALANCER_HOSTNAME
```

LoadBalancer provisioning requires appropriate AWS networking and load balancer controller/cloud integration. If it remains pending, troubleshoot the service events and cluster networking before assuming it is available.

## 24. Troubleshooting Commands

All pods:

```bash
kubectl get pods -A
```

All services:

```bash
kubectl get svc -A
```

All deployments:

```bash
kubectl get deployments -A
```

Kafka:

```bash
kubectl get kafka,kafkanodepool,kafkatopic -n kafka
```

Persistent volumes:

```bash
kubectl get pv
kubectl get pvc -A
```

Backend logs:

```bash
kubectl logs deployment/enterprise-backend -n enterprise
```

Consumer logs:

```bash
kubectl logs deployment/enterprise-consumer -n enterprise
```

Frontend logs:

```bash
kubectl logs deployment/enterprise-frontend -n enterprise
```

Describe pod:

```bash
kubectl describe pod POD_NAME -n enterprise
```

Check events:

```bash
kubectl get events -A --sort-by='.lastTimestamp'
```

## 25. Important Production Improvements

The current project is a learning environment with one worker node and one Kafka broker.

For production, consider:

- Multiple EKS worker nodes across Availability Zones
- Kafka replication and multiple brokers
- Application autoscaling
- Ingress with HTTPS
- AWS Load Balancer Controller
- Secrets Manager
- GitHub Actions CI/CD
- Prometheus and Grafana
- Centralized logs
- Backup and disaster recovery
- Resource monitoring and cost controls

## 26. AWS Cleanup

AWS resources can incur charges even when applications are not receiving traffic.

When the learning environment is no longer required, delete the EKS cluster:

```bash
eksctl delete cluster \
  --name enterprise-devops-eks \
  --region ap-south-1
```

Before deleting, check persistent volumes and other resources. Retained EBS volumes and ECR images may continue to incur charges.

---

## Project Repository

https://github.com/Dharmendrasingh9760/enterprise-devops-platform

**Project:** Enterprise DevOps Platform

**Region:** ap-south-1

**Container Registry:** Amazon ECR

**Orchestration:** Amazon EKS

**Messaging:** Apache Kafka with Strimzi

**Backend:** FastAPI

**Frontend:** React + Nginx
