# Provider credential setup

Use a dedicated account or project for this demo where each provider supports it. Never put these values in Git, screenshots, issue text, or browser-shared logs. Managed values belong in Coolify runtime variables; BYOK values belong only in the application's local browser form.

## Tinder

Required values: `TINDER_AUTH_TOKEN`, `TINDER_PERSISTENT_DEVICE_ID`, and, when the authorized account requires a different contract, `TINDER_CLIENT_VERSION`.

Tinder does not publish a supported developer-key flow for the private endpoints used here. For an account covered by explicit written permission:

1. Sign in to Tinder using that authorized account.
2. In the browser developer tools, inspect a successful Tinder web request. Copy its `X-Auth-Token` request header into `TINDER_AUTH_TOKEN` and its `persistent-device-id` header into `TINDER_PERSISTENT_DEVICE_ID`.
3. Keep `TINDER_CLIENT_VERSION=7.31.0` initially. Change it only after a redacted contract check shows the authorized account requires another value.
4. Verify `GET /v2/recs/core` with a redacted response-shape check before enabling managed access. The August 2026 contract check returned 401 without `persistent-device-id` and 200 when that header was present; short-lived Tinder session headers were not required.

The token and persistent device ID are account credentials, not general-purpose API keys. Do not use another person's session or expose managed values to the frontend. If Tinder no longer sends these headers or rejects the endpoint, stop and revalidate the authorized integration rather than automating login or bypassing controls.

## Mapbox

Required value: `MAPBOX_ACCESS_TOKEN`.

1. Sign in and open the [Mapbox Access Tokens page](https://console.mapbox.com/account/access-tokens/).
2. Create a token dedicated to this demo. The application needs public geocoding access; it does not need secret account-management scopes.
3. Copy the token, normally prefixed with `pk.`, into `MAPBOX_ACCESS_TOKEN`.

Mapbox documents token creation, scopes, URL restrictions, and rotation in its [token management guide](https://docs.mapbox.com/accounts/guides/tokens/).

## Replicate

Required value: `REPLICATE_API_TOKEN`.

1. Open [Replicate API tokens](https://replicate.com/account/api-tokens).
2. Create a separately named token for this demo.
3. Copy the `r8_...` value into `REPLICATE_API_TOKEN`.

The application calls the pinned CLIP feature model. Replicate's [token guide](https://replicate.com/docs/topics/security/api-tokens/) covers creation, revocation, and rotation.

## Pinecone

Required values: `PINECONE_API_KEY` and `PINECONE_INDEX_NAME`.

1. In the Pinecone console, select a project, open **API keys**, and create a key for this demo. Copy it immediately; Pinecone does not show it again. See [Manage API keys](https://docs.pinecone.io/guides/projects/manage-api-keys).
2. Create a bring-your-own-vectors serverless index. It must be **dense**, use **768 dimensions**, and use the **cosine** metric because that is the output contract of the pinned CLIP model. See [Create an index](https://docs.pinecone.io/guides/index-data/create-an-index).
3. Put the key in `PINECONE_API_KEY` and the exact index name in `PINECONE_INDEX_NAME`.

Namespaces isolate each managed or BYOK data scope inside the selected index.

## Cloudflare R2

Required values: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ACCESS_KEY_ID`, `CLOUDFLARE_SECRET_ACCESS_KEY`, and `CLOUDFLARE_R2_BUCKET`.

1. In Cloudflare, open **Storage & databases → R2 → Overview**.
2. Create or select a private bucket. Public access is unnecessary because the app generates short-lived presigned URLs.
3. Under **Manage API Tokens**, create an R2 S3 token with **Object Read & Write**, scoped to that one bucket when possible.
4. Copy the Access Key ID and Secret Access Key immediately. The secret cannot be viewed again.
5. Copy the account ID from the R2 overview. The S3 endpoint is derived as `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`; the application derives it from the account ID.

Cloudflare's [R2 S3 setup](https://developers.cloudflare.com/r2/get-started/s3/) and [R2 authentication guide](https://developers.cloudflare.com/r2/api/tokens/) document these fields. R2 uses the `auto` region.

## Application-only secrets

Managed hosting also uses:

- `APP_SESSION_SECRET`: at least 32 random characters, generated independently from every provider token;
- `APP_PASSKEY`: the human-entered interview passkey;
- `MANAGED_ACCESS_ENABLED`: set to `false` for BYOK-only hosting and to `true` only when the complete managed provider set has passed its contract checks.

Changing `APP_PASSKEY` invalidates existing managed sessions. Disabling managed access also invalidates them. BYOK sessions do not use server-owned provider values.
