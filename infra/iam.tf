# Additive grants only: an authoritative binding would strip access made outside Terraform.

resource "google_service_account" "runtime" {
  account_id   = "otoqi-runtime"
  display_name = "OTOQI API"

  depends_on = [google_project_service.apis]
}

# The release job migrates and seeds: it never needs the JWT secret, so it never runs as the API.
resource "google_service_account" "release" {
  account_id   = "otoqi-release"
  display_name = "OTOQI release job"

  depends_on = [google_project_service.apis]
}

resource "google_service_account" "deployer" {
  account_id   = "otoqi-deployer"
  display_name = "OTOQI deployer, impersonated by GitHub Actions"

  depends_on = [google_project_service.apis]
}

resource "google_project_iam_member" "runtime_cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = google_service_account.runtime.member

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_iam_member" "runtime_jwt_secret" {
  secret_id = google_secret_manager_secret.jwt_secret.id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.runtime.member
}

resource "google_secret_manager_secret_iam_member" "runtime_database_password" {
  secret_id = google_secret_manager_secret.database_password.id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.runtime.member
}

resource "google_project_iam_member" "release_cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = google_service_account.release.member

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_iam_member" "release_database_password" {
  secret_id = google_secret_manager_secret.database_password.id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.release.member
}

# The deployer pushes images, then rolls out the job and the service, each as its own account.

resource "google_artifact_registry_repository_iam_member" "deployer_registry" {
  repository = google_artifact_registry_repository.images.name
  location   = google_artifact_registry_repository.images.location
  role       = "roles/artifactregistry.writer"
  member     = google_service_account.deployer.member
}

resource "google_cloud_run_v2_job_iam_member" "deployer_release_job" {
  name     = google_cloud_run_v2_job.release.name
  location = google_cloud_run_v2_job.release.location
  role     = "roles/run.developer"
  member   = google_service_account.deployer.member
}

resource "google_cloud_run_v2_service_iam_member" "deployer_api" {
  name     = google_cloud_run_v2_service.api.name
  location = google_cloud_run_v2_service.api.location
  role     = "roles/run.developer"
  member   = google_service_account.deployer.member
}

resource "google_service_account_iam_member" "deployer_acts_as_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deployer.member
}

resource "google_service_account_iam_member" "deployer_acts_as_release" {
  service_account_id = google_service_account.release.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deployer.member
}

# Anyone may call the API: it authenticates its own users.
resource "google_cloud_run_v2_service_iam_member" "public_api" {
  name     = google_cloud_run_v2_service.api.name
  location = google_cloud_run_v2_service.api.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}
