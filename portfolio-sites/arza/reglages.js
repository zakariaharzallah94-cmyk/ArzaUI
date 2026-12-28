/* Tout ce qui change d'un hébergement à l'autre. Dépôt public : l'e-mail reste vide ici, il n'est que dans la version en ligne. */
window.ARZA = {
  mail: '',
  /* adresse de rdv.php une fois le site sur son vrai hébergement ; vide = la demande part par e-mail */
  serveur: '',
  /* heures d'appel par jour de la semaine (0 = dimanche), toutes les 30 minutes */
  heures: {
    1: ['12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00'], 2: ['12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00'],
    3: ['12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00'], 4: ['12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00'],
    5: ['12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00'], 6: ['10:00', '10:30', '11:00', '11:30', '12:00']
  },
  /* jours sans appel, en plus des dimanches et des jours fériés : 'AAAA-MM-JJ' */
  fermes: [],
  jours: 18
};
