# Who Are You Becoming?
An interactive career journey with milestone evidence, mentor feedback and a public recruiter view. Next.js, React Flow, TypeScript, Express, MongoDB, Cloudinary and Socket.IO.

## Local development
Use a supported Node.js version (22+). Install the client and server dependencies independently:
```sh
npm ci --prefix server
npm ci --prefix client
```

Create local environment files; never commit actual values.
- server/.env: PORT (5000), CLIENT_URL (http://localhost:3000), MONGO_URI, JWT_SECRET (random, 32+ characters), CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, OAUTH_SYNC_SECRET (random, 32+ characters).
- client/.env.local: NEXT_PUBLIC_API_URL (http://localhost:5000), BACKEND_URL (http://localhost:5000), AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_APPLE_ID, AUTH_APPLE_SECRET, OAUTH_SYNC_SECRET (same value as server; server-side only, not NEXT_PUBLIC).

Run `npm run dev` and `npm run dev:client` in separate terminals. Configure the OAuth providers' callback URLs for your deployment. Run `npm run build` to compile both packages.

## Access and deployment
- New accounts have the user role. A trusted database administrator must assign mentor/recruiter roles; never accept a role from public registration.
- OAuth identities are synchronized only by the trusted NextAuth server. Existing accounts with another sign-in method require a verified linking flow; automatic linking is disabled.
- Private milestone/evidence reads and writes require the owner. Public milestone evidence and feedback are read-only for visitors. Only mentors can submit feedback.
- Uploaded Cloudinary files historically use public delivery URLs. Database authorization alone does not revoke previously shared media URLs. Do not use this deployment for sensitive evidence until authenticated media delivery and migration are implemented.
- Rotate all previously exposed database, JWT, Cloudinary and other credentials before deployment, set the new OAuth bridge secret on both deployments, and reauthenticate existing sessions. Keep secrets out of repository history and deployment logs.

## Validation before deployment
With a disposable database and Cloudinary test account, verify two separate users cannot access each other's private milestone evidence; public evidence remains readable; ordinary users cannot post feedback; mentors can; direct OAuth sync without the bridge secret fails; user responses contain no password hashes; uploads with unsupported types and overstated sizes fail; Google/Apple/email sign-in and public/private visibility are tested after setting deployment variables. Check the existing public recruiter contact-email behavior against the intended privacy policy.
