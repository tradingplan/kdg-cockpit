# Cloudflare R3
   
**`CLOUDFLARE_R2_ACCESS_KEY_ID` is not a built-in Cloudflare environment variable.** It's a user-defined variable that stores your R2 S3-compatible API access key ID, used when interacting with R2 via the S3 API (e.g., with `aws-sdk`, `boto3`, etc.).

## How to get your R2 access key ID

1. Go to **R2** → **Overview** in the Cloudflare dashboard
2. Click **Manage R2 API Tokens** (or go to **Account Home** → **R2** → **Manage API Tokens**)
3. Click **Create API Token**
4. Choose the permissions:
   - **Object Read & Write** — for uploading and reading objects
   - **Object Read Only** — for read-only access
5. Select which bucket(s) the token applies to (or all buckets)
6. Click **Create API Token**
7. You'll see:
   - **Access Key ID** → this goes in `CLOUDFLARE_R2_ACCESS_KEY_ID`
   - **Secret Access Key** → this goes in `CLOUDFLARE_R2_SECRET_ACCESS_KEY`
   - **Endpoint URL** → `https://<account_id>.r2.cloudflarestorage.com`

> ⚠️ The **Secret Access Key** is only shown once — save it securely immediately.

## Using it in your app

```bash
# .env
CLOUDFLARE_R2_ACCESS_KEY_ID=your-access-key-id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your-secret-access-key
CLOUDFLARE_R2_ACCOUNT_ID=229aa51b1b21db6a41342da5fd448a
```

Example with the AWS SDK (Node.js):

```javascript
const S3 = require('aws-sdk/clients/s3');

const s3 = new S3({
  endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
  region: 'auto',
});
```

## If you're using Workers

For Workers, you don't need S3 API keys at all — bind the R2 bucket directly in `wrangler.toml`:

```toml
[[r2_buckets]]
binding = "MY_BUCKET"
bucket_name = "tradingplan-projects"
```

Then access it in your Worker code as `env.MY_BUCKET`.