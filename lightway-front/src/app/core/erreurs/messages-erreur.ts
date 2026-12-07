import { HttpErrorResponse } from '@angular/common/http';
import type { Probleme } from '../auth/auth.models';
import { AccesReserveError } from '../auth/auth.service';

export interface MessageErreur {
  message: string;
  /** Code métier du contrat, pour adapter l'écran (retour à l'étape 1, par exemple). */
  code: string;
}

/** Délai Retry-After converti en texte : « 1 minute », « 15 minutes ». */
export function formaterDelai(secondes: number): string {
  const minutes = Math.max(1, Math.ceil(secondes / 60));
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

/**
 * Traduit une erreur de l'API en message court, préventif et actionnable (guide § 3 et § 7).
 * Le message du serveur n'est jamais analysé : seul le code métier compte.
 */
export function messageErreur(
  erreur: unknown,
  parDefaut = 'La connexion n’a pas abouti. Réessayez.',
): MessageErreur {
  if (erreur instanceof AccesReserveError) {
    return {
      code: 'ROLE_NON_AUTORISE',
      message:
        'Cet espace est réservé aux administrateurs. Utilisez l’application mobile Lightway.',
    };
  }
  if (!(erreur instanceof HttpErrorResponse)) {
    return { code: 'INCONNUE', message: 'Une erreur inattendue est survenue. Réessayez.' };
  }
  if (erreur.status === 0) {
    return {
      code: 'HORS_CONNEXION',
      message: 'Connexion au serveur impossible. Vérifiez votre réseau, puis réessayez.',
    };
  }
  const probleme = erreur.error as Partial<Probleme> | null;
  const code = probleme?.code ?? `HTTP_${erreur.status}`;
  switch (code) {
    case 'IDENTIFIANTS_INCORRECTS':
      return { code, message: 'Adresse e-mail ou mot de passe incorrect.' };
    case 'TROP_DE_TENTATIVES': {
      const delai = Number(erreur.headers.get('Retry-After'));
      const attente =
        Number.isFinite(delai) && delai > 0 ? formaterDelai(delai) : 'quelques minutes';
      return { code, message: `Trop de tentatives. Réessayez dans ${attente}.` };
    }
    case 'COMPTE_SUSPENDU':
      return { code, message: 'Ce compte est suspendu. Contactez un super-administrateur.' };
    case 'COMPTE_NON_VERIFIE':
      return {
        code,
        message: 'Ce compte n’est pas encore activé. Contactez un super-administrateur.',
      };
    case 'CODE_INVALIDE':
      return { code, message: 'Code incorrect. Vérifiez le dernier e-mail reçu.' };
    case 'CODE_EXPIRE':
      return { code, message: 'Ce code a expiré. Demandez-en un nouveau.' };
    case 'VALIDATION':
      return { code, message: 'Vérifiez les informations saisies.' };
    case 'NON_AUTHENTIFIE':
      return { code, message: 'Votre session a expiré. Reconnectez-vous.' };
    case 'ACCES_INTERDIT':
      return { code, message: 'Cette action est réservée au super-administrateur.' };
    case 'IDENTIFIANT_EXISTANT':
      return { code, message: 'Un compte utilise déjà cette adresse e-mail.' };
    case 'UTILISATEUR_INTROUVABLE':
      return { code, message: 'Ce compte n’existe plus. Actualisez la liste.' };
    case 'DERNIER_SUPER_ADMINISTRATEUR':
      return {
        code,
        message: 'Le super-administrateur ne peut être ni suspendu, ni supprimé, ni rétrogradé.',
      };
    case 'SUPER_ADMINISTRATEUR_UNIQUE':
      return {
        code,
        message: 'La plateforme n’a qu’un super-administrateur : ce compte reste administrateur.',
      };
    case 'ACTION_SUR_SOI':
      return { code, message: 'Vous ne pouvez pas faire cette action sur votre propre compte.' };
    case 'TRANSITION_INVALIDE':
      return { code, message: 'Le statut du compte a changé entre-temps. Actualisez la liste.' };
    case 'INVITATION_INVALIDE':
      return {
        code,
        message: 'Ce lien d’activation est invalide ou a expiré. Demandez-en un nouveau.',
      };
    case 'MOT_DE_PASSE_FAIBLE':
      return {
        code,
        message:
          'Mot de passe trop faible : 10 caractères au moins, avec une majuscule, une minuscule et un chiffre.',
      };
    default:
      if (erreur.status >= 500 || code === 'SERVICE_INDISPONIBLE' || code === 'DELAI_DEPASSE')
        return {
          code,
          message: 'Le service est momentanément indisponible. Réessayez dans un instant.',
        };
      return { code, message: parDefaut };
  }
}
