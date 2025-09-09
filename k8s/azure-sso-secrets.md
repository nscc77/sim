# Azure AD SSO Secrets Management for EKS

This guide covers how to securely manage Azure AD SSO credentials in Kubernetes/EKS environments.

## 🔐 Secret Management Options

### Option 1: Kubernetes Secrets (Basic)
### Option 2: AWS Secrets Manager + External Secrets Operator (Recommended)
### Option 3: HashiCorp Vault
### Option 4: Azure Key Vault (if using Azure resources)

---

## 🎯 Option 1: Kubernetes Secrets (Basic)

### Create the Secret
```bash
# Create Kubernetes secret
kubectl create secret generic azure-ad-sso \
  --from-literal=AZURE_AD_CLIENT_ID="your-actual-client-id" \
  --from-literal=AZURE_AD_CLIENT_SECRET="your-actual-client-secret" \
  --from-literal=AZURE_AD_TENANT_ID="your-actual-tenant-id" \
  --namespace=your-app-namespace

# Optional: Enable SSO-only mode
kubectl create secret generic azure-ad-config \
  --from-literal=SSO_ONLY_MODE="true" \
  --namespace=your-app-namespace
```

### Update Deployment
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sim-app
spec:
  template:
    spec:
      containers:
      - name: sim-app
        image: your-app-image
        envFrom:
        - secretRef:
            name: azure-ad-sso
        - secretRef:
            name: azure-ad-config
        # ... other env vars
```

---

## 🚀 Option 2: AWS Secrets Manager + External Secrets Operator (Recommended)

### 1. Store Secrets in AWS Secrets Manager
```bash
# Create secret in AWS Secrets Manager
aws secretsmanager create-secret \
  --name "sim-app/azure-ad-sso" \
  --description "Azure AD SSO credentials for Sim application" \
  --secret-string '{
    "AZURE_AD_CLIENT_ID": "your-actual-client-id",
    "AZURE_AD_CLIENT_SECRET": "your-actual-client-secret", 
    "AZURE_AD_TENANT_ID": "your-actual-tenant-id",
    "SSO_ONLY_MODE": "true"
  }'
```

### 2. Install External Secrets Operator
```bash
# Install External Secrets Operator
helm repo add external-secrets https://charts.external-secrets.io
helm install external-secrets external-secrets/external-secrets -n external-secrets-system --create-namespace
```

### 3. Create SecretStore
```yaml
# k8s/secret-store.yaml
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: aws-secrets-manager
  namespace: your-app-namespace
spec:
  provider:
    aws:
      service: SecretsManager
      region: us-west-2  # Your AWS region
      auth:
        # Use IRSA (IAM Roles for Service Accounts)
        jwt:
          serviceAccountRef:
            name: sim-app-sa
```

### 4. Create ExternalSecret
```yaml
# k8s/external-secret.yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: azure-ad-sso
  namespace: your-app-namespace
spec:
  refreshInterval: 15s
  secretStoreRef:
    name: aws-secrets-manager
    kind: SecretStore
  target:
    name: azure-ad-sso
    creationPolicy: Owner
  data:
  - secretKey: AZURE_AD_CLIENT_ID
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_CLIENT_ID
  - secretKey: AZURE_AD_CLIENT_SECRET
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_CLIENT_SECRET
  - secretKey: AZURE_AD_TENANT_ID
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_TENANT_ID
  - secretKey: SSO_ONLY_MODE
    remoteRef:
      key: sim-app/azure-ad-sso
      property: SSO_ONLY_MODE
```

### 5. Setup IRSA (IAM Roles for Service Accounts)
```bash
# Create IAM policy
cat > secrets-policy.json << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "secretsmanager:GetSecretValue",
                "secretsmanager:DescribeSecret"
            ],
            "Resource": [
                "arn:aws:secretsmanager:us-west-2:ACCOUNT-ID:secret:sim-app/azure-ad-sso*"
            ]
        }
    ]
}
EOF

aws iam create-policy \
  --policy-name SimAppSecretsPolicy \
  --policy-document file://secrets-policy.json

# Create service account with IRSA
eksctl create iamserviceaccount \
  --name sim-app-sa \
  --namespace your-app-namespace \
  --cluster your-cluster-name \
  --attach-policy-arn arn:aws:iam::ACCOUNT-ID:policy/SimAppSecretsPolicy \
  --approve
```

### 6. Update Deployment
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sim-app
spec:
  template:
    spec:
      serviceAccountName: sim-app-sa
      containers:
      - name: sim-app
        image: your-app-image
        envFrom:
        - secretRef:
            name: azure-ad-sso  # Created by ExternalSecret
```

---

## 🏗️ Option 3: HashiCorp Vault

### 1. Store Secrets in Vault
```bash
# Store secrets in Vault
vault kv put secret/sim-app/azure-ad-sso \
  AZURE_AD_CLIENT_ID="your-actual-client-id" \
  AZURE_AD_CLIENT_SECRET="your-actual-client-secret" \
  AZURE_AD_TENANT_ID="your-actual-tenant-id" \
  SSO_ONLY_MODE="true"
```

### 2. Configure Vault SecretStore
```yaml
# k8s/vault-secret-store.yaml
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: vault-backend
  namespace: your-app-namespace
spec:
  provider:
    vault:
      server: "https://vault.your-domain.com"
      path: "secret"
      version: "v2"
      auth:
        kubernetes:
          mountPath: "kubernetes"
          role: "sim-app-role"
          serviceAccountRef:
            name: sim-app-sa
```

### 3. Create ExternalSecret for Vault
```yaml
# k8s/vault-external-secret.yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: azure-ad-sso
  namespace: your-app-namespace
spec:
  refreshInterval: 15s
  secretStoreRef:
    name: vault-backend
    kind: SecretStore
  target:
    name: azure-ad-sso
    creationPolicy: Owner
  data:
  - secretKey: AZURE_AD_CLIENT_ID
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_CLIENT_ID
  - secretKey: AZURE_AD_CLIENT_SECRET
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_CLIENT_SECRET
  - secretKey: AZURE_AD_TENANT_ID
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_TENANT_ID
  - secretKey: SSO_ONLY_MODE
    remoteRef:
      key: sim-app/azure-ad-sso
      property: SSO_ONLY_MODE
```

---

## 🔵 Option 4: Azure Key Vault

### 1. Store Secrets in Azure Key Vault
```bash
# Create secrets in Azure Key Vault
az keyvault secret set --vault-name "your-keyvault" --name "AZURE-AD-CLIENT-ID" --value "your-actual-client-id"
az keyvault secret set --vault-name "your-keyvault" --name "AZURE-AD-CLIENT-SECRET" --value "your-actual-client-secret"
az keyvault secret set --vault-name "your-keyvault" --name "AZURE-AD-TENANT-ID" --value "your-actual-tenant-id"
az keyvault secret set --vault-name "your-keyvault" --name "SSO-ONLY-MODE" --value "true"
```

### 2. Configure Azure Key Vault SecretStore
```yaml
# k8s/azure-keyvault-secret-store.yaml
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: azure-keyvault
  namespace: your-app-namespace
spec:
  provider:
    azurekv:
      vaultUrl: "https://your-keyvault.vault.azure.net/"
      authType: "WorkloadIdentity"  # or ServicePrincipal
      serviceAccountRef:
        name: sim-app-sa
```

---

## 🔄 Complete Deployment Example

Here's a complete deployment example using AWS Secrets Manager:

```yaml
# k8s/complete-deployment.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: sim-app

---
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: aws-secrets-manager
  namespace: sim-app
spec:
  provider:
    aws:
      service: SecretsManager
      region: us-west-2
      auth:
        jwt:
          serviceAccountRef:
            name: sim-app-sa

---
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: azure-ad-sso
  namespace: sim-app
spec:
  refreshInterval: 15s
  secretStoreRef:
    name: aws-secrets-manager
    kind: SecretStore
  target:
    name: azure-ad-sso
    creationPolicy: Owner
  data:
  - secretKey: AZURE_AD_CLIENT_ID
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_CLIENT_ID
  - secretKey: AZURE_AD_CLIENT_SECRET
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_CLIENT_SECRET
  - secretKey: AZURE_AD_TENANT_ID
    remoteRef:
      key: sim-app/azure-ad-sso
      property: AZURE_AD_TENANT_ID
  - secretKey: SSO_ONLY_MODE
    remoteRef:
      key: sim-app/azure-ad-sso
      property: SSO_ONLY_MODE

---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sim-app
  namespace: sim-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: sim-app
  template:
    metadata:
      labels:
        app: sim-app
    spec:
      serviceAccountName: sim-app-sa
      containers:
      - name: sim-app
        image: your-registry/sim-app:latest
        ports:
        - containerPort: 3000
        envFrom:
        - secretRef:
            name: azure-ad-sso
        env:
        - name: NODE_ENV
          value: "production"
        - name: NEXT_PUBLIC_APP_URL
          value: "https://your-domain.com"
        # Add other non-secret env vars here
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
```

---

## 🛡️ Security Best Practices

### 1. Rotation
- **AWS Secrets Manager**: Enable automatic rotation
- **Vault**: Set up lease renewal and rotation policies
- **Azure Key Vault**: Configure secret expiration and rotation

### 2. Access Control
- **Use RBAC**: Limit which pods can access secrets
- **Principle of least privilege**: Only grant necessary permissions
- **Audit access**: Monitor secret access logs

### 3. Network Security
- **Private endpoints**: Use VPC endpoints for AWS services
- **Network policies**: Restrict pod-to-pod communication
- **TLS everywhere**: Encrypt all traffic

---

## 📋 Deployment Checklist

- [ ] Choose secret management approach
- [ ] Store Azure AD credentials in chosen system
- [ ] Configure IRSA/service accounts with minimal permissions
- [ ] Install and configure External Secrets Operator (if using)
- [ ] Create SecretStore and ExternalSecret resources
- [ ] Update deployment to use secrets
- [ ] Test secret retrieval and app functionality
- [ ] Configure secret rotation
- [ ] Set up monitoring and alerting
- [ ] Document access procedures for your team

---

## 🔍 Troubleshooting

### Common Issues

#### External Secrets not syncing
```bash
# Check ExternalSecret status
kubectl describe externalsecret azure-ad-sso -n sim-app

# Check External Secrets Operator logs
kubectl logs -n external-secrets-system deployment/external-secrets
```

#### IRSA permission issues
```bash
# Verify service account annotations
kubectl get sa sim-app-sa -o yaml

# Test AWS permissions
kubectl run debug --image=amazon/aws-cli --rm -it -- aws sts get-caller-identity
```

#### Secret not found in pod
```bash
# Check if secret was created
kubectl get secret azure-ad-sso -n sim-app

# Verify secret contents (be careful - this shows values!)
kubectl get secret azure-ad-sso -o yaml -n sim-app
```

This approach ensures your Azure AD SSO credentials are securely managed and never hardcoded in your containers or configuration files!
