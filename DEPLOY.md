1. Build with Node 22 and npm install && npm run build.
2. Create a D1 database named phk-ename-card, add its database_id to wrangler.jsonc and create the private R2 bucket phk-ename-card-images. Apply drizzle/0000_colossal_blizzard.sql to D1.
3. Set the Cloudflare Worker secret ADMIN_PASSWORD to a long random ASCII password using the dashboard or wrangler secret put. The administration page uses the username admin with HTTPS Basic authentication.
4. Deploy with npx wrangler deploy. Set public/deployment.json to {"worker":"https://YOUR-ACTUAL-WORKER-HOST"} and rebuild.
5. Publish dist to GitHub Pages. Test a new card, QR, images, contact download and deactivation before sharing.
