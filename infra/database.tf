resource "google_sql_database_instance" "main" {
  name             = "otoqi-postgres"
  database_version = "POSTGRES_17"
  region           = var.region
  # The data is the seed, which the release job loads again: teardown may delete it.
  deletion_protection = false

  settings {
    # Shared-core tiers exist only in Enterprise, and Postgres 16+ defaults to Enterprise Plus.
    edition           = "ENTERPRISE"
    tier              = "db-f1-micro"
    availability_type = "ZONAL"

    # The smallest disk, on HDD, at a fixed size: no growth shows up on the bill.
    disk_type       = "PD_HDD"
    disk_size       = 10
    disk_autoresize = false

    backup_configuration {
      enabled                        = false
      point_in_time_recovery_enabled = false
    }

    ip_configuration {
      # Public IP, no authorised network: only the Cloud SQL connector, which checks IAM, gets in.
      ipv4_enabled = true
      ssl_mode     = "ENCRYPTED_ONLY"
      # The per-instance CA is the one Cloud Run's built-in connector reaches in every environment.
      server_ca_mode = "GOOGLE_MANAGED_INTERNAL_CA"
    }
  }

  depends_on = [google_project_service.apis]
}

resource "google_sql_database" "app" {
  name     = "otoqi"
  instance = google_sql_database_instance.main.name
}

resource "google_sql_user" "api" {
  name     = "otoqi"
  instance = google_sql_database_instance.main.name
  password = random_password.database.result
  # Postgres refuses to drop a role that owns tables; deleting the instance removes it.
  deletion_policy = "ABANDON"
}
