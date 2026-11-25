export class InvalidCredentialsError extends Error {
  constructor() {
    super("Identifiants invalides.");
    this.name = "InvalidCredentialsError";
  }
}

export class InvalidRecoveryTokenError extends Error {
  constructor() {
    super("Ce lien de récupération est invalide ou a expiré.");
    this.name = "InvalidRecoveryTokenError";
  }
}

export class AuthServiceUnavailableError extends Error {
  constructor() {
    super("Le service d’authentification est temporairement indisponible.");
    this.name = "AuthServiceUnavailableError";
  }
}

export class PasswordUpdateRejectedError extends Error {
  constructor() {
    super("Le mot de passe n’a pas pu être modifié.");
    this.name = "PasswordUpdateRejectedError";
  }
}

export class AuthStoreError extends Error {
  constructor() {
    super("Le stockage sécurisé des sessions Supabase est indisponible.");
    this.name = "AuthStoreError";
  }
}
