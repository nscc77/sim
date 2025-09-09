# Azure AD SSO Setup Guide

This guide will help you configure Azure AD as your Single Sign-On (SSO) provider, where only users in your Azure AD tenant can access the application.

## ✅ Implementation Complete

Your application now has:
- **Azure AD SSO authentication**
- **Tenant-based access control** (only users in your Azure AD can sign up)
- **SSO-only mode** (optional: disable email/password authentication)
- **Automatic user validation** based on Azure AD membership

## 🔧 Environment Configuration

Add these variables to your `.env` file:

### Required Variables
```bash
# Azure AD Configuration
AZURE_AD_CLIENT_ID=your-azure-ad-client-id-here
AZURE_AD_CLIENT_SECRET=your-azure-ad-client-secret-here
AZURE_AD_TENANT_ID=your-azure-ad-tenant-id-here

# Enable SSO-only mode (optional - disables email/password login)
SSO_ONLY_MODE=true
```

### Optional Restrictions (Advanced)
```bash
# Restrict to specific emails within your tenant (optional)
AZURE_AD_ALLOWED_EMAILS=admin@yourcompany.com,manager@yourcompany.com

# Restrict to specific domains within your tenant (optional)
AZURE_AD_ALLOWED_DOMAINS=yourcompany.com,subsidiary.com
```

## 🔑 Azure AD App Registration Setup

Since you already registered your app, ensure these settings:

### 1. Authentication Settings
- **Redirect URIs:**
  - Production: `https://yourdomain.com/api/auth/callback/microsoft`
  - Development: `http://localhost:3000/api/auth/callback/microsoft`

### 2. API Permissions
Grant these Microsoft Graph permissions:
- `User.Read` (Delegated)
- `email` (Delegated) 
- `openid` (Delegated)
- `profile` (Delegated)

### 3. Supported Account Types
- **Single tenant**: Only users in your Azure AD can sign in ✅
- **Multi-tenant**: Users from any Azure AD can sign in
- **Personal accounts**: Users with personal Microsoft accounts

Choose "Single tenant" for maximum security.

## 🚀 How It Works

### User Access Flow
1. **User clicks "Continue with Microsoft"**
2. **Redirected to Azure AD login**
3. **Azure AD validates user is in your tenant**
4. **User authenticates with their Azure AD credentials**
5. **Azure AD redirects back with user info**
6. **App creates/updates user account**
7. **User is signed in**

### Access Control
- ✅ **Users in your Azure AD tenant**: Can sign up and access
- ❌ **Users outside your tenant**: Cannot authenticate via Azure AD
- ❌ **Users with personal Microsoft accounts**: Cannot authenticate (with single tenant setup)

## 📋 User Management

### Adding Users
1. Go to Azure AD Admin Portal
2. Navigate to **Users > All users**
3. Click **New user**
4. Add user with your company domain

### Removing Users
1. Go to Azure AD Admin Portal
2. Navigate to **Users > All users**
3. Find user and click **Delete**

### User Roles (Optional)
You can assign Azure AD roles and use them in your app:
- Global Administrator
- User Administrator
- Custom roles

## 🧪 Testing the Setup

### 1. Enable SSO Mode
```bash
SSO_ONLY_MODE=true
```

### 2. Restart Your App
```bash
bun run dev
```

### 3. Test Login Flow
1. Go to `/login`
2. You should see only "Continue with Microsoft" button
3. No email/password form should be visible
4. Click Microsoft button to test authentication

### 4. Test Access Control
- **Valid tenant user**: Should be able to sign in
- **External user**: Should be blocked by Azure AD
- **No Azure AD account**: Should be blocked

## 🛡️ Security Features

### Automatic Security
- **Tenant validation**: Only your Azure AD users can authenticate
- **Token validation**: Azure AD handles all token security
- **Session management**: Secure session handling via Better Auth
- **Account linking**: Users can link multiple accounts safely

### Optional Additional Security
- **Email restrictions**: Limit to specific emails within tenant
- **Domain restrictions**: Limit to specific domains within tenant
- **Role-based access**: Use Azure AD roles in your app (future enhancement)

## 🔍 Troubleshooting

### Common Issues

#### "SSO is configured but Azure AD is not available"
- Check your environment variables are set correctly
- Verify `AZURE_AD_CLIENT_ID`, `AZURE_AD_CLIENT_SECRET`, and `AZURE_AD_TENANT_ID`
- Restart your application

#### "Access restricted" error
- User is not in your Azure AD tenant
- Check if user exists in Azure AD Admin Portal
- Verify tenant ID is correct

#### Authentication fails
- Check redirect URIs in Azure AD app registration
- Verify API permissions are granted and admin consented
- Check application logs for specific error messages

### Logs to Check
The app logs useful information about authentication:
```
[AzureSSO] Allowing Azure AD tenant user { email: "user@company.com" }
[Auth] Azure AD SSO user validation for Microsoft OAuth
```

## 📚 Next Steps

### Optional Enhancements
1. **Role-based permissions**: Use Azure AD roles in your app
2. **Group membership**: Control access based on Azure AD groups  
3. **Conditional access**: Leverage Azure AD conditional access policies
4. **Multi-factor authentication**: Enforce MFA through Azure AD

### Production Checklist
- [ ] Update redirect URIs for production domain
- [ ] Set `SSO_ONLY_MODE=true` if desired
- [ ] Test with real Azure AD users
- [ ] Configure any email/domain restrictions
- [ ] Monitor authentication logs
- [ ] Document user onboarding process

## 🎯 Summary

Your Azure AD SSO is now configured with:
- ✅ **Secure authentication** via Azure AD
- ✅ **Tenant-based access control**
- ✅ **Optional SSO-only mode** 
- ✅ **User management through Azure AD**
- ✅ **No separate user allowlists to maintain**

Users are managed entirely in Azure AD - add them there to give access, remove them there to revoke access. The application automatically respects your Azure AD tenant membership!
