resource "google_artifact_registry_repository" "images" {
  repository_id = "otoqi"
  location      = var.region
  format        = "DOCKER"

  # Deletes every image but the five most recent, enough to roll back: KEEP wins over DELETE.
  cleanup_policies {
    id     = "delete-all"
    action = "DELETE"

    condition {
      tag_state = "ANY"
    }
  }

  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"

    most_recent_versions {
      keep_count = 5
    }
  }

  depends_on = [google_project_service.apis]
}
