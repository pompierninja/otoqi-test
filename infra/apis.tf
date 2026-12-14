resource "google_project_service" "apis" {
  for_each = toset([
    "artifactregistry.googleapis.com",
    "cloudresourcemanager.googleapis.com", # project-level IAM grants
    "iam.googleapis.com",
    "iamcredentials.googleapis.com", # CI trades its federated token for the deployer's
    "run.googleapis.com",
    "secretmanager.googleapis.com",
    "sqladmin.googleapis.com", # the instance, and the connector Cloud Run reaches it through
    "sts.googleapis.com",      # CI trades GitHub's OIDC token for a federated one
  ])

  service = each.value
  # Teardown deletes the project; disabling APIs one by one would trip over their dependencies.
  disable_on_destroy = false
}
