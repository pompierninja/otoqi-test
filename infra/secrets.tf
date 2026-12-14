# HS256 needs a key at least as long as its hash (RFC 7518 §3.2): the API refuses a shorter one.
resource "random_bytes" "jwt_secret" {
  length = 32
}

resource "random_password" "database" {
  length = 32
}

resource "google_secret_manager_secret" "jwt_secret" {
  secret_id = "otoqi-jwt-secret"

  replication {
    user_managed {
      replicas {
        location = var.region
      }
    }
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "jwt_secret" {
  secret      = google_secret_manager_secret.jwt_secret.id
  secret_data = random_bytes.jwt_secret.base64
}

resource "google_secret_manager_secret" "database_password" {
  secret_id = "otoqi-database-password"

  replication {
    user_managed {
      replicas {
        location = var.region
      }
    }
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "database_password" {
  secret      = google_secret_manager_secret.database_password.id
  secret_data = random_password.database.result
}
