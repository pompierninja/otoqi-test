variable "project_id" {
  description = "The GCP project that holds every resource, created by hand with its billing."
  type        = string
}

variable "region" {
  description = "The region of every regional resource."
  type        = string
}

# Ids, not names: a new repository or account under an old name has a new id, so it gets no access.
variable "github_repository_id" {
  description = "Numeric id of the GitHub repository allowed to deploy."
  type        = string

  validation {
    condition     = can(regex("^[0-9]+$", var.github_repository_id))
    error_message = "github_repository_id is the repository's numeric id."
  }
}

variable "github_repository_owner_id" {
  description = "Numeric id of the account that owns that repository."
  type        = string

  validation {
    condition     = can(regex("^[0-9]+$", var.github_repository_owner_id))
    error_message = "github_repository_owner_id is the owner's numeric id."
  }
}

variable "api_min_instances" {
  description = "API instances kept warm: 0 scales to zero, 1 on demo day removes the cold start."
  type        = number
  default     = 0
}
