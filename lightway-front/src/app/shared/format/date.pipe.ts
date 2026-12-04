import { Pipe, type PipeTransform } from '@angular/core';

const FORMAT_DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const FORMAT_DATE_HEURE = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Date ISO en français : « 4 déc. 2026 » ou, avec l'heure, « 4 déc. 2026, 14:05 ». */
export function formaterDate(iso: string | null | undefined, avecHeure = false): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return (avecHeure ? FORMAT_DATE_HEURE : FORMAT_DATE).format(date);
}

@Pipe({ name: 'lwDate' })
export class DatePipe implements PipeTransform {
  transform(iso: string | null | undefined, avecHeure = false, vide = '—'): string {
    return formaterDate(iso, avecHeure) || vide;
  }
}
