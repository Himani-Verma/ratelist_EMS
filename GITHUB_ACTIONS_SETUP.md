# 🚀 GitHub Actions CI/CD Setup Guide

## ✅ What's Been Set Up

GitHub Actions workflows have been configured for automated CI/CD checks.

---

## 📋 Workflows Created

### **1. Main CI Workflow (`.github/workflows/ci.yml`)**

**Triggers:**
- Push to `main`, `dev`, or `master` branches
- Pull requests to these branches

**What It Does:**
- ✅ Checks out code
- ✅ Sets up Node.js 20 with npm cache
- ✅ Installs dependencies with `npm ci`
- ✅ Runs ESLint (`npm run lint`)
- ✅ Runs tests with coverage (`npm run test:ci`)
- ✅ Builds Next.js app
- ✅ Uploads coverage report as artifact
- ✅ Comments on PR with test results

### **2. Code Quality Workflow (`.github/workflows/code-quality.yml`)**

**Triggers:**
- Pull requests only

**What It Does:**
- ✅ Checks code formatting with Prettier
- ✅ Runs ESLint
- ✅ Comments on PR if formatting issues found

---

## 🔐 Required GitHub Secrets

Before the workflows work, you need to add secrets in GitHub:

### **Setup Steps:**

1. Go to your repository on GitHub
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add these secrets:

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_SECRET` | JWT signing secret | `your-secret-key-here` |

### **To Add Secrets:**
```
GitHub Repository
  ↓
Settings
  ↓
Secrets and variables
  ↓
Actions
  ↓
New repository secret
  ↓
Add: MONGODB_URI
Add: JWT_SECRET
```

---

## 🎯 Workflow Execution

### **On Push:**
```
Developer pushes code
  ↓
GitHub Actions triggered
  ↓
CI workflow runs:
  - Install dependencies
  - Lint code
  - Run tests
  - Build app
  - Upload coverage
```

### **On Pull Request:**
```
Developer opens PR
  ↓
Both workflows run:
  ↓
CI workflow:
  - Run full checks
  - Post comment with results
  
Code Quality workflow:
  - Check formatting
  - Run ESLint
  - Comment on issues
```

---

## 📊 Coverage Reports

Coverage reports are uploaded as artifacts and available for 7 days.

### **To Download:**
1. Go to **Actions** tab
2. Click on a workflow run
3. Scroll to **Artifacts**
4. Download `coverage-report`

### **View Coverage:**
```bash
# After downloading, open in browser
open coverage/index.html
```

---

## 🧪 Local Testing

Before pushing, test locally:

```bash
# 1. Install dependencies
npm ci

# 2. Run linting
npm run lint

# 3. Run tests
npm test

# 4. Check formatting
npm run format:check

# 5. Build the app
npm run build
```

If all commands pass locally, they should pass in CI.

---

## 🐛 Troubleshooting

### **CI Fails on Linting:**
```bash
# Fix locally
npm run lint:fix

# Or format everything
npm run format
```

### **CI Fails on Tests:**
```bash
# Run tests locally
npm test

# Check for errors
npm run test:coverage
```

### **CI Fails on Build:**
```bash
# Build locally
npm run build

# Check for errors
# Fix any TypeScript or build errors
```

### **Coverage Too Low:**
```bash
# Increase coverage
npm run test:coverage

# Check what's not covered
# Add tests for uncovered code
```

---

## 🔧 Workflow Customization

### **Change Node Version:**
Edit `.github/workflows/ci.yml`:
```yaml
with:
  node-version: '18'  # Change as needed
```

### **Add More Branches:**
Edit `on.push.branches`:
```yaml
on:
  push:
    branches: [main, dev, staging]
```

### **Skip CI for Certain Commits:**
Add to commit message:
```bash
git commit -m "Update docs [skip ci]"
```

---

## 📝 Pull Request Template

A PR template has been created at `.github/PULL_REQUEST_TEMPLATE.md`.

It includes:
- ✅ Description section
- ✅ Type of change
- ✅ Testing checklist
- ✅ Code quality checklist
- ✅ Screenshots section
- ✅ Related issues section

---

## 🎯 Best Practices

### **1. Always Test Locally First:**
```bash
npm run lint && npm test && npm run build
```

### **2. Keep Coverage High:**
- Aim for 80%+ coverage
- Add tests for new features
- Update tests for bug fixes

### **3. Fix Linting Issues:**
- Don't commit with linting errors
- Use `npm run lint:fix` to auto-fix
- Check pre-commit hooks work

### **4. Meaningful Commit Messages:**
```
feat: Add user authentication
fix: Resolve login issue
refactor: Improve error handling
docs: Update README
test: Add unit tests for User component
```

---

## 🚀 Deployment Integration

### **Add to CI for Deployment:**
```yaml
- name: 🚀 Deploy to Production
  if: github.ref == 'refs/heads/main' && job.status == 'success'
  run: |
    # Your deployment commands
    npm run deploy
```

### **Netlify/Vercel:**
```yaml
- name: Deploy to Netlify
  uses: netlify/actions/cli@master
  with:
    args: deploy --build --prod
```

---

## 📈 Monitoring

### **Check Workflow Status:**
1. Go to **Actions** tab
2. See all workflow runs
3. Click on a run to see details
4. Check individual step logs

### **Badges (Optional):**
Add to README:
```markdown
![CI](https://github.com/username/repo/workflows/CI/badge.svg)
```

---

## ✅ Summary

**What's Ready:**
- ✅ CI workflow configured
- ✅ Code quality workflow configured
- ✅ PR template created
- ✅ Coverage reporting enabled
- ✅ Artifact uploads configured
- ✅ Automated comments on PRs

**What You Need to Do:**
1. ✅ Add GitHub secrets (MONGODB_URI, JWT_SECRET)
2. ✅ Push code to trigger workflows
3. ✅ Monitor Actions tab for status

**Next Steps:**
1. Add secrets in GitHub Settings
2. Make a test commit
3. Check workflow execution
4. Review results

---

## 🎉 Benefits

- ✅ **Automated Quality Checks:** Every commit is tested
- ✅ **Early Bug Detection:** Catch issues before merge
- ✅ **Consistent Codebase:** Enforce style and formatting
- ✅ **Coverage Tracking:** Monitor test coverage
- ✅ **Team Confidence:** Know code quality before review

**Your CI/CD pipeline is now ready!** 🚀

