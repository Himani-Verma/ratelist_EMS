# GitHub Actions Workflows

This directory contains GitHub Actions workflows for CI/CD.

## 📋 Workflows

### **1. CI Pipeline (`ci.yml`)**
Main continuous integration pipeline that runs on every push and pull request.

**Steps:**
- Checkout code
- Setup Node.js 20
- Install dependencies with `npm ci`
- Run ESLint
- Run tests with coverage
- Build Next.js app
- Upload coverage artifacts

### **2. Code Quality (`code-quality.yml`)**
Checks code quality on pull requests.

**Steps:**
- Check Prettier formatting
- Run ESLint
- Comment on PR if issues found

## 🔐 Secrets Required

Add these secrets in GitHub Settings → Secrets and variables → Actions:

- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - JWT signing secret

## 🚀 Usage

Workflows run automatically on:
- Push to `main`, `dev`, or `master` branches
- Pull requests to these branches

## 📊 Artifacts

Coverage reports are uploaded as artifacts and kept for 7 days.

## 🔗 Related

- See `GITHUB_ACTIONS_SETUP.md` for full setup guide
- See main README for project overview

