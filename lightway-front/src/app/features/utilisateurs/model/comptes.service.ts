import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import type {
  CompteCree,
  FiltreUtilisateurs,
  ModificationUtilisateur,
  NouvelAdministrateur,
  PageUtilisateurs,
  UtilisateurAdmin,
} from './comptes.models';

export const URL_UTILISATEURS = '/api/v1/users';

/** Gestion des comptes par l'administration (UC-AUTH-10, UC-ADM-08). */
@Injectable({ providedIn: 'root' })
export class ComptesService {
  private readonly http = inject(HttpClient);

  lister(filtre: FiltreUtilisateurs): Observable<PageUtilisateurs> {
    let params = new HttpParams().set('page', filtre.page).set('taille', filtre.taille);
    if (filtre.role) params = params.set('role', filtre.role);
    if (filtre.statut) params = params.set('statut', filtre.statut);
    const recherche = filtre.recherche?.trim();
    if (recherche) params = params.set('recherche', recherche);
    return this.http.get<PageUtilisateurs>(URL_UTILISATEURS, { params });
  }

  lire(id: string): Observable<UtilisateurAdmin> {
    return this.http.get<UtilisateurAdmin>(`${URL_UTILISATEURS}/${encodeURIComponent(id)}`);
  }

  /** Réservé au super-administrateur : le compte attend son activation par lien. */
  creerAdministrateur(donnees: NouvelAdministrateur): Observable<CompteCree> {
    return this.http.post<CompteCree>(URL_UTILISATEURS, donnees);
  }

  modifier(id: string, modification: ModificationUtilisateur): Observable<UtilisateurAdmin> {
    return this.http.patch<UtilisateurAdmin>(
      `${URL_UTILISATEURS}/${encodeURIComponent(id)}`,
      modification,
    );
  }

  suspendre(id: string, motif: string): Observable<UtilisateurAdmin> {
    return this.http.post<UtilisateurAdmin>(
      `${URL_UTILISATEURS}/${encodeURIComponent(id)}/suspension`,
      { motif },
    );
  }

  reactiver(id: string): Observable<UtilisateurAdmin> {
    return this.http.post<UtilisateurAdmin>(
      `${URL_UTILISATEURS}/${encodeURIComponent(id)}/reactivation`,
      {},
    );
  }

  renvoyerInvitation(id: string): Observable<boolean> {
    return this.http
      .post<{
        invitationEnvoyee: boolean;
      }>(`${URL_UTILISATEURS}/${encodeURIComponent(id)}/invitation`, {})
      .pipe(map((r) => r.invitationEnvoyee));
  }

  supprimer(id: string): Observable<void> {
    return this.http.delete<void>(`${URL_UTILISATEURS}/${encodeURIComponent(id)}`);
  }
}
