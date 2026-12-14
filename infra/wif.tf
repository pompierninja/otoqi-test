# GitHub Actions deploys without a key: each run trades GitHub's OIDC token for a short-lived one.

locals {
  deploy_ref = "refs/heads/main"
  # GitHub's workflow_ref claim: <owner>/<repository>/<path to the workflow>@<ref>.
  deploy_workflow_ref = "${var.github_repository}/.github/workflows/ci.yml@${local.deploy_ref}"
}

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github"
  display_name              = "GitHub Actions"

  depends_on = [google_project_service.apis]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub OIDC"

  # Any workflow or trigger on main could otherwise mint deploy credentials: only ci.yml, on a push.
  attribute_condition = join(" && ", [
    "assertion.repository_id == '${var.github_repository_id}'",
    "assertion.repository_owner_id == '${var.github_repository_owner_id}'",
    "assertion.ref == '${local.deploy_ref}'",
    "assertion.workflow_ref == '${local.deploy_workflow_ref}'",
    "assertion.event_name == 'push'",
  ])

  attribute_mapping = {
    "google.subject"          = "assertion.sub"
    "attribute.repository_id" = "assertion.repository_id"
  }

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account_iam_member" "deployer_federation" {
  service_account_id = google_service_account.deployer.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository_id/${var.github_repository_id}"
}
