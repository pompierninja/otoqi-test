output "service_url" {
  description = "The API's public URL; the API itself answers under /api/v1."
  value       = google_cloud_run_v2_service.api.uri
}

output "service_name" {
  description = "The Cloud Run service CI rolls out."
  value       = google_cloud_run_v2_service.api.name
}

output "release_job_name" {
  description = "The Cloud Run job CI runs before each rollout."
  value       = google_cloud_run_v2_job.release.name
}

output "registry" {
  description = "Where CI pushes the API's images."
  value       = google_artifact_registry_repository.images.registry_uri
}

output "workload_identity_provider" {
  description = "The provider GitHub Actions authenticates through."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "deployer_service_account" {
  description = "The account GitHub Actions deploys as."
  value       = google_service_account.deployer.email
}

output "runtime_service_account" {
  description = "The account the API runs as."
  value       = google_service_account.runtime.email
}

output "release_service_account" {
  description = "The account the release job runs as: the database, never the JWT secret."
  value       = google_service_account.release.email
}

output "database_connection_name" {
  description = "The Cloud SQL instance, as the connector names it."
  value       = google_sql_database_instance.main.connection_name
}
