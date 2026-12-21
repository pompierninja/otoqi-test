# Deployment

The API runs on Cloud Run in a GCP project of its own, described by Terraform in
[`infra/`](../infra/), one file per concern, and the web app on Netlify. Every push to `main` deploys
both.

> [!NOTE]
> **Shut down.** The technical test is over: the GCP project is deleted and the `deploy` job is
> gone from [`ci.yml`](../.github/workflows/ci.yml). To deploy again, set up a new project as in
> [First time](#first-time), then bring the job back from the commit
> `ci: stop deploying the shut-down demo`.

## First time

Done once by hand, outside Terraform:
- the project `otoqi-demo-be7422`, with billing linked;
- the state bucket `otoqi-demo-be7422-tfstate` in `europe-west1`, versioned, with uniform access
  and public access prevention, readable by the project's owners only: the state holds the
  generated secrets;
- a 10 EUR/month budget alert on the billing account.

Then, with Terraform 1.15 and the credentials of a project owner
(`gcloud auth application-default login`):

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # the project, the region, the repository's name and ids
terraform init
terraform apply
```

The apply enables the APIs it needs, then creates the Cloud SQL instance (several minutes), the two
secrets, the image registry, the runtime, release and deployer accounts, the federation that lets
this repository's deploy workflow, run by a push to `main`, act as the deployer, and the `otoqi-api`
service and `otoqi-release` job, each running as its own account. Both start on Google's sample
image until CI deploys the API's.

The deploy job reads five values. They are repository variables, not secrets: federation needs no
key. From `infra/`:

```bash
gh variable set GCP_PROJECT_ID --body otoqi-demo-be7422
gh variable set GCP_REGION --body europe-west1
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --body "$(terraform output -raw workload_identity_provider)"
gh variable set GCP_DEPLOYER_SERVICE_ACCOUNT --body "$(terraform output -raw deployer_service_account)"
gh variable set GCP_REGISTRY --body "$(terraform output -raw registry)"
```

`terraform output -raw service_url` gives the service's URL. It goes, as is, into the `/api/*`
redirect of [`netlify.toml`](../netlify.toml), since Netlify does not expand variables in redirects.
`terraform output` also names the service and the job, the runtime and release accounts and the
Cloud SQL connection.

Last, the Netlify site `otoqi-test` is linked to this repository, with deploy previews turned off in
its settings: a pull request's preview would serve unreviewed code in front of the production API,
and `netlify.toml` cannot forbid it, since each pull request brings its own copy of that file.

On demo day, `terraform apply -var api_min_instances=1` keeps one instance warm, so the first
request meets no cold start; a plain `terraform apply` scales back to zero afterwards.

## Every push to `main`

Once the `api`, `web`, `flows` and `terraform` checks pass, the `deploy` job of
[`ci.yml`](../.github/workflows/ci.yml) signs in as the deployer through federation, then:
1. builds the API's image for `linux/amd64`, tags it with the commit's SHA and pushes it to the
   registry;
2. points the `otoqi-release` job at that image and runs it to the end: migrations, then the seed;
3. only then rolls the `otoqi-api` service out to the same image; the new revision takes the
   traffic once it has started.

A failed check or release stops the deploy, and the service keeps its current revision. Deploys
never run in parallel and are never cancelled midway; a merge that lands while one runs waits, and
a newer one replaces it in the queue, which is harmless since each image holds every earlier
change. A pull request never deploys: the federation admits only `ci.yml` run by a push to `main`,
so no other workflow, and no manual or scheduled run, can take the deployer's identity.

Netlify builds the web app on its own, with no token in GitHub: in `web/`, the typecheck, the tests
and the build, then it publishes `dist/` and forwards `/api/*` to the service, as
[`netlify.toml`](../netlify.toml) says. So the web app can go live a few minutes before the API it
calls, and a change to the contract ships in two steps (expand, then contract): the API first
accepts and sends both forms, the web app moves, then the old form goes. The files Netlify serves
carry a `'self'`-only Content Security Policy, whose styles also admit, by its hash, the one
stylesheet React Aria injects; the API's responses keep the headers the API sets.

## Rollback

With a project owner's credentials, send the traffic back to an earlier revision:

```bash
gcloud run revisions list --service otoqi-api --region europe-west1 --project otoqi-demo-be7422
gcloud run services update-traffic otoqi-api --to-revisions <revision>=100 \
  --region europe-west1 --project otoqi-demo-be7422
```

The traffic then stays on that revision, and later deploys add revisions without serving them:
`--to-latest` in place of `--to-revisions` hands it back to the newest. A rollback does not undo a
migration: the earlier revision runs on the current schema. The registry keeps the five most recent
images, so only the last few revisions can still start.

## Teardown

```bash
cd infra
terraform destroy
gcloud projects delete otoqi-demo-be7422   # the state bucket goes with the project
```
