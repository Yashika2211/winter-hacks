# Raen Basera backend

API Gateway (HTTP API) + one Lambda + two DynamoDB tables, defined with CDK. It implements the contract the frontend already uses in `../src/api.ts`.

| Route | Auth | Notes |
| --- | --- | --- |
| `GET /shelters?lat&lon&radius` | none | radius capped at 50 km; PIN hashes are never returned |
| `POST /shelters/{id}/beds` `{bedsFree, pin}` | shelter PIN | clamped to capacity; stamps `updatedAt` on the server |
| `GET /reports?lat&lon&radius` | `x-volunteer-code` | hides resolved and expired (6 h) reports |
| `POST /reports` `{lat, lon, note?}` | none | coordinates rounded to ~100 m before storing; note capped at 140 chars |
| `POST /reports/{id}/claim` | `x-volunteer-code` | atomic conditional write; **409** if held; claim lasts 60 min |
| `POST /reports/{id}/resolve` `{outcome}` | `x-volunteer-code` | `helped` or `not_found` |

Tables: `Shelters` (key `id`, retained on stack delete) and `Reports` (key `id`, DynamoDB TTL on `expiresAt` deletes after 6 hours).

## Test (no AWS account needed)

```bash
npm install
npm test            # 19 tests: handler logic, plus the frontend's real HTTP client run against the handler over a local socket
npm run typecheck
npx cdk synth -c volunteerCode="any-8+-chars"   # builds the CloudFormation template locally
```

## Deploy (needs AWS credentials: `aws login`)

```bash
cd backend
npx cdk bootstrap                                   # once per account and region
npx cdk deploy -c volunteerCode="<team code>" -c allowedOrigin="https://main.<id>.amplifyapp.com"
```

The output `ApiUrl` goes into Amplify as the environment variable `VITE_API_URL`; then redeploy the frontend. Region defaults to `ap-south-1`.

## Load shelters

Put real shelters in a JSON file (see `data/shelters.sample.json`) with a PIN each, then:

```bash
npx tsx scripts/seed.ts <SheltersTable output> data/shelters.json
```

Only the PIN's salted SHA-256 is stored. The script refuses `verified: true` without a `sourceUrl`. Delete the PINs from the file after loading and give each caretaker their PIN in person.

## Security notes and limits

- The volunteer team code is shared, and only its hash is in the deployed template. Rotate it by redeploying with a new `-c volunteerCode`. Real per-volunteer sign-in (for example Cognito) is the next step.
- Short numeric PINs are weak against guessing. Use 6+ digits and add lockout before real use.
- `POST /reports` is anonymous; the only server-side brake is stage throttling (20 req/s, burst 40). Add AWS WAF rate rules per IP before launch.
- Reads use a DynamoDB `Scan` and filter by distance in code. Fine for hundreds of shelters and live reports; switch to a geohash key and a Query if it grows.
- Logs never include bodies or coordinates. Set `allowedOrigin` to the Amplify URL, not `*`, in production.
- This was verified with unit tests and `cdk synth` only. It has **not** been deployed or load-tested.
