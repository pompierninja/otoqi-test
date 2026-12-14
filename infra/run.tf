locals {
  # Google's public sample serves until CI deploys the API's image, which CI owns from then on.
  placeholder_image = "us-docker.pkg.dev/cloudrun/container/hello"
  container_limits  = { cpu = "1", memory = "512Mi" }

  cloud_sql_volume     = "cloudsql"
  cloud_sql_mount_path = "/cloudsql"
  database_env = {
    DATABASE_HOST = "${local.cloud_sql_mount_path}/${google_sql_database_instance.main.connection_name}"
    DATABASE_USER = google_sql_user.api.name
    DATABASE_NAME = google_sql_database.app.name
  }
}

resource "google_cloud_run_v2_service" "api" {
  name                = "otoqi-api"
  location            = var.region
  deletion_protection = false

  template {
    service_account = google_service_account.runtime.email

    scaling {
      min_instance_count = var.api_min_instances
      # 3 × DB_POOL_SIZE (3) × 2 revisions mid-deploy + the release job = 19 of db-f1-micro's 25.
      max_instance_count = 3
    }

    volumes {
      name = local.cloud_sql_volume

      cloud_sql_instance {
        instances = [google_sql_database_instance.main.connection_name]
      }
    }

    containers {
      image = local.placeholder_image

      resources {
        limits = local.container_limits
        # CPU, and its bill, only while a request runs; a boost at start shortens a cold start.
        cpu_idle          = true
        startup_cpu_boost = true
      }

      volume_mounts {
        name       = local.cloud_sql_volume
        mount_path = local.cloud_sql_mount_path
      }

      dynamic "env" {
        for_each = local.database_env

        content {
          name  = env.key
          value = env.value
        }
      }

      env {
        name = "DATABASE_PASSWORD"

        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.database_password.secret_id
            version = google_secret_manager_secret_version.database_password.version
          }
        }
      }

      env {
        name = "JWT_SECRET"

        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.jwt_secret.secret_id
            version = google_secret_manager_secret_version.jwt_secret.version
          }
        }
      }
    }
  }

  lifecycle {
    # CI deploys with gcloud, which sets the image and records itself as the client.
    ignore_changes = [client, client_version, template[0].containers[0].image]
  }

  depends_on = [
    google_project_service.apis,
    # Cloud Run checks a revision's access to its secrets at deploy: the runtime grants come first.
    google_project_iam_member.runtime_cloudsql_client,
    google_secret_manager_secret_iam_member.runtime_database_password,
    google_secret_manager_secret_iam_member.runtime_jwt_secret,
  ]
}

# Migrates and seeds before each deploy; like compose's release, it gets the database settings only.
resource "google_cloud_run_v2_job" "release" {
  name                = "otoqi-release"
  location            = var.region
  deletion_protection = false

  template {
    template {
      service_account = google_service_account.release.email

      volumes {
        name = local.cloud_sql_volume

        cloud_sql_instance {
          instances = [google_sql_database_instance.main.connection_name]
        }
      }

      containers {
        image   = local.placeholder_image
        command = ["npm", "run", "release"]

        resources {
          limits = local.container_limits
        }

        volume_mounts {
          name       = local.cloud_sql_volume
          mount_path = local.cloud_sql_mount_path
        }

        dynamic "env" {
          for_each = local.database_env

          content {
            name  = env.key
            value = env.value
          }
        }

        env {
          name = "DATABASE_PASSWORD"

          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.database_password.secret_id
              version = google_secret_manager_secret_version.database_password.version
            }
          }
        }
      }
    }
  }

  lifecycle {
    ignore_changes = [client, client_version, template[0].template[0].containers[0].image]
  }

  depends_on = [
    google_project_service.apis,
    google_project_iam_member.release_cloudsql_client,
    google_secret_manager_secret_iam_member.release_database_password,
  ]
}
