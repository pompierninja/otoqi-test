terraform {
  # Created by hand: a backend reads no variables, and a state cannot live in a bucket it manages.
  backend "gcs" {
    bucket = "otoqi-demo-be7422-tfstate"
    prefix = "infra"
  }
}
