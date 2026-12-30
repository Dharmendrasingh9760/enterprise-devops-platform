# Enterprise DevOps Platform

An end-to-end DevOps project built using **AWS EKS, Kubernetes, Apache Kafka, Strimzi, FastAPI, React, Docker and Amazon ECR**.

This project demonstrates an event-driven microservices architecture where a React frontend sends order requests to a FastAPI backend. The backend publishes order events to Kafka, and a separate consumer processes those events.

## 1. Architecture

```text
                 User
                  |
                  v
             React Frontend
                  |
                  v
             Nginx Proxy
                  |
                  v
             FastAPI Backend
                  |
             Kafka Producer
                  |
                  v
             Apache Kafka
               (orders)
                  |
             Kafka Consumer
                  |
                  v
            Order Processing
```

### Infrastructure

- AWS EC2 – Management server
- Amazon EKS – Kubernetes cluster
- EC2 Managed Node Group – Application workloads
- Amazon ECR – Docker image registry
- Amazon EBS – Persistent Kafka storage
- Strimzi – Kafka operator on Kubernetes
- GP3 – Kubernetes persistent storage

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| AWS EC2 | Management server |
| AWS EKS | Kubernetes orchestration |
| Docker | Containerization |
| Amazon ECR | Container image storage |
| Apache Kafka | Event streaming |
| Strimzi | Kafka management on Kubernetes |
| FastAPI | Backend REST API |
| React | Frontend application |
| Nginx | Frontend web server and reverse proxy |
| Kubernetes | Application deployment |
| EBS CSI Driver | Persistent volume provisioning |

## 3. AWS Configuration

AWS Region:

```text
ap-south-1
```

EKS Cluster:

```text
enterprise-devops-eks
```

Node Group:

```text
enterprise-workers
```

Instance Type:

```text
t3.large
```

Kubernetes Version:

```text
1.37
```

Configure AWS CLI:

```bash
aws configure
```

Verify AWS identity:

```bash
aws sts get-caller-identity
```

Update kubeconfig:

```bash
aws eks update-kubeconfig \
  --region ap-south-1 \
  --name enterprise-devops-eks
```

Verify cluster:

```bash
kubectl get nodes
kubectl get pods -A
```

## 4. EKS Cluster Creation

Create the cluster using eksctl:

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

## 5. EBS CSI Driver and GP3 Storage

Associate the IAM OIDC provider:

```bash
eksctl utils associate-iam-oidc-provider \
  --cluster enterprise-devops-eks \
  --region ap-south-1 \
  --approve
```

Create the EBS CSI driver service account and IAM permissions:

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

Install the EBS CSI addon:

```bash
eksctl create addon \
  --name aws-ebs-csi-driver \
  --cluster enterprise-devops-eks \
  --region ap-south-1 \
  --force
```

Create GP3 StorageClass:

```bash
kubectl apply -f gp3-storageclass.yaml
```

Verify:

```bash
kubectl get storageclass
kubectl get pods -n kube-system
```

## 6. Install Strimzi Kafka Operator

Create Kafka namespace:

```bash
kubectl create namespace kafka
```

Install Strimzi using Helm:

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

## 7. Kafka Cluster Configuration

Kafka cluster is deployed using Strimzi and KRaft mode.

Configuration file:

```text
kafka-cluster.yaml
```

Apply:

```bash
kubectl apply -f kafka-cluster.yaml -n kafka
```

Verify:

```bash
kubectl get kafka -n kafka
kubectl get kafkanodepool -n kafka
kubectl get pods -n kafka
kubectl get pvc -n kafka
```

Kafka bootstrap service:

```text
enterprise-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092
```

## 8. Create Kafka Topic

Topic configuration file:

```text
kafka-topic.yaml
```

Topic name:

```text
orders
```

Apply:

```bash
kubectl apply -f kafka-topic.yaml
```

Verify:

```bash
kubectl get kafkatopic -n kafka
kubectl describe kafkatopic orders -n kafka
```

## 9. FastAPI Backend

Backend directory:

```text
backend/
```

Main functionality:

- FastAPI REST API
- Health check endpoint
- Order creation endpoint
- Kafka Producer integration
- JSON event publishing

Install dependencies locally:

```bash
pip install -r backend/requirements.txt
```

Build Docker image:

```bash
docker build -t enterprise-backend:latest ./backend
```

Backend endpoints:

```text
GET  /
GET  /health
POST /orders
```

Kafka configuration:

```text
KAFKA_BOOTSTRAP_SERVERS=enterprise-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092
```

## 10. Kafka Consumer

Consumer directory:

```text
consumer/
```

Consumer responsibilities:

- Subscribe to `orders` topic
- Receive order events
- Deserialize JSON messages
- Process received events

Build image:

```bash
docker build -t enterprise-consumer:latest ./consumer
```

## 11. Amazon ECR Configuration

AWS ECR repositories:

```text
enterprise-backend
enterprise-consumer
enterprise-frontend
```

Login:

```bash
aws ecr get-login-password --region ap-south-1 | docker login \
  --username AWS \
  --password-stdin 274197532294.dkr.ecr.ap-south-1.amazonaws.com
```

Docker image tags:

```text
274197532294.dkr.ecr.ap-south-1.amazonaws.com/enterprise-backend:latest

274197532294.dkr.ecr.ap-south-1.amazonaws.com/enterprise-consumer:latest

274197532294.dkr.ecr.ap-south-1.amazonaws.com/enterprise-frontend:latest
```

Push images:

```bash
docker push 274197532294.dkr.ecr.ap-south-1.amazonaws.com/enterprise-backend:latest

docker push 274197532294.dkr.ecr.ap-south-1.amazonaws.com/enterprise-consumer:latest

docker push 274197532294.dkr.ecr.ap-south-1.amazonaws.com/enterprise-frontend:latest
```

## 12. Kubernetes Application Deployment

Application namespace:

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

Verify deployments:

```bash
kubectl get deployments -n enterprise
kubectl get services -n enterprise
kubectl get pods -n enterprise
```

## 13. React Frontend and Nginx

Frontend directory:

```text
frontend/
```

The React application provides an order submission interface.

Nginx responsibilities:

- Serve React production build
- Handle frontend routes
- Reverse proxy API requests to FastAPI
- Forward `/api/orders` to the backend `/orders` endpoint

Nginx upstream:

```text
enterprise-backend.enterprise.svc.cluster.local:8000
```

Frontend Docker image uses a multi-stage build:

1. Node.js builds the React application.
2. Nginx serves the production build.

## 14. End-to-End Order Testing

Check backend health:

```bash
kubectl port-forward svc/enterprise-backend 8000:8000 -n enterprise
```

Open another terminal:

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{
  "status": "healthy"
}
```

Create an order:

```bash
curl -X POST http://localhost:8000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "ORD-1001",
    "product": "Laptop",
    "amount": 55000
  }'
```

Expected response:

```json
{
  "message": "Order event published to Kafka",
  "event": {
    "event_type": "ORDER_CREATED"
  }
}
```

Check consumer logs:

```bash
kubectl logs -n enterprise \
  -l app=enterprise-consumer \
  --all-pods=true \
  --prefix=true \
  --tail=100
```

The consumer should display the received order event.

## 15. Useful Kubernetes Commands

View all pods:

```bash
kubectl get pods -A
```

View all services:

```bash
kubectl get svc -A
```

View deployments:

```bash
kubectl get deployments -A
```

View persistent volumes:

```bash
kubectl get pv
kubectl get pvc -A
```

View Kafka resources:

```bash
kubectl get kafka,kafkanodepool,kafkatopic -n kafka
```

View application logs:

```bash
kubectl logs deployment/enterprise-backend -n enterprise

kubectl logs deployment/enterprise-consumer -n enterprise

kubectl logs deployment/enterprise-frontend -n enterprise
```

## 16. GitHub Repository

Repository:

https://github.com/Dharmendrasingh9760/enterprise-devops-platform

Push code:

```bash
git add .
git commit -m "Update enterprise DevOps platform documentation"
git push origin main
```

## 17. Future Improvements

- GitHub Actions CI/CD pipeline
- Automated Docker builds
- Automatic ECR image publishing
- Automated EKS deployments
- Multiple Kafka consumers
- Kafka UI
- Prometheus and Grafana monitoring
- Kubernetes autoscaling
- Ingress and TLS configuration
- High availability and production hardening

## 18. Important Notes

This is a learning and demonstration environment with a single EKS worker and a single Kafka broker. It is not a highly available production deployment.

AWS EKS, EC2, EBS and Load Balancer resources may incur charges. Review AWS resources and costs when the project is not in use.

Never commit AWS credentials, private keys, passwords or Kubernetes secrets to GitHub.

---

**Project:** Enterprise DevOps Platform  
**Cloud Provider:** AWS  
**Region:** ap-south-1  
**Orchestration:** Amazon EKS  
**Messaging:** Apache Kafka with Strimzi  
**Backend:** FastAPI  
**Frontend:** React  
**Container Registry:** Amazon ECR
