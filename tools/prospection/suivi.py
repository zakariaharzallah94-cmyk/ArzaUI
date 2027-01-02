#!/usr/bin/env python3
"""Tableau de suivi des appels : python3 suivi.py <choix.json> <sortie.xlsx>"""
import sys, json, datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
P = json.load(open(sys.argv[1])); VIDES = 30
NUIT, CREME, SAISIE, GRIS = '16232E', 'F3F1EC', 'FFF4CC', '6B747C'
F = lambda **k: Font(name='Arial', **{'size': 11, 'color': NUIT, **k}); fond = lambda c: PatternFill('solid', fgColor=c)
bas = Border(bottom=Side(style='thin', color='DDD9D0')); H = Alignment(vertical='center', wrap_text=True); C = Alignment(horizontal='center', vertical='center', wrap_text=True)
wb = Workbook(); s = wb.active; s.title = 'Suivi'; m = wb.create_sheet('Messages'); r = wb.create_sheet('Réglages')

STATUTS = ['À appeler', 'Maquette envoyée', 'À rappeler', 'Signé', 'Non merci']
r['A1'] = 'Réglages'; r['A1'].font = F(size=18, bold=True)
for i, (a, b, c) in enumerate([('1re relance, jours après le premier appel', 3, 'Rythme vu dans le diaporama TikTok du 25/12 : 3, 7 et 14 jours'), ('2e relance', 7, ''), ('3e relance, la dernière', 14, 'Ensuite on arrête'),
                               ('Prix du site (€)', 1000, 'Ton offre : 300 € puis 700 €')], 3):
    r.cell(i, 1, a).font = F(); r.cell(i, 2, b).font = F(bold=True); r.cell(i, 2).fill = fond(SAISIE); r.cell(i, 2).alignment = C; r.cell(i, 3, c).font = F(color=GRIS, size=10)
r['B6'].number_format = '#,##0'
r['A9'] = 'Statuts'; r['C9'] = 'Jours fériés jusqu’à fin 2027 (la relance passe au jour ouvré suivant)'
for c in ('A9', 'C9'): r[c].font = F(bold=True)
for i, x in enumerate(STATUTS, 10): r.cell(i, 1, x).font = F()
FERIES = [(2026, 12, 25)] + [(2027, *x) for x in [(1, 1), (3, 29), (5, 1), (5, 6), (5, 8), (5, 17), (7, 14), (8, 15), (11, 1), (11, 11), (12, 25)]]
for i, a in enumerate(FERIES, 10): x = r.cell(i, 3, dt.date(*a)); x.number_format = 'dd/mm/yyyy'; x.font = F(); x.alignment = Alignment(horizontal='left')
FER = f"'Réglages'!$C$10:$C${9 + len(FERIES)}"

s['A1'] = 'Suivi des appels'; s['A1'].font = F(size=20, bold=True); s.row_dimensions[1].height = 34
s['A2'] = 'Remplis seulement les cases jaunes : statut, date du premier appel, nombre de relances faites, notes. Le reste se calcule tout seul.'
s['A3'] = 'Liste contrôlée le 23/12/2026 : avant chaque appel, retape l’adresse du site, elle a pu être réparée.'
for c in ('A2', 'A3'): s[c].font = F(color=GRIS, size=10)
T, X = 8, 9; D0 = 10; D1 = D0 + len(P) + VIDES - 1; R = lambda c: f'${c}${D0}:${c}${D1}'
for c, t, f, n in [('A', 'À appeler', f'=COUNTIF({R("G")},"Premier appel")', '0'), ('B', 'À relancer', f'=COUNTIF({R("G")},"Relancer")', '0'),
                   ('C', 'Signés', f'=COUNTIF({R("C")},"Signé")', '0'), ('D', 'Vendu (€)', "=C6*'Réglages'!$B$6", '#,##0')]:
    s[f'{c}5'] = t; s[f'{c}5'].font = F(color='FFFFFF', size=10); s[f'{c}6'] = f; s[f'{c}6'].font = F(color='FFFFFF', size=18, bold=True); s[f'{c}6'].number_format = n
    for l in '56': s[c + l].fill = fond(NUIT); s[c + l].alignment = C
s.row_dimensions[6].height = 32
COL = [('Entreprise', 30), ('Téléphone', 17), ('Statut', 19), ('Premier appel', 15), ('Relances faites', 12), ('Prochaine relance', 15), ('À faire', 17), ('Ce qui ne va pas sur son site', 46), ('Métier', 14), ('Ville', 28), ('Notes', 40)]
for i, (t, w) in enumerate(COL, 1):
    x = s.cell(T, i, t); x.font = F(bold=True, color='FFFFFF', size=10); x.fill = fond(NUIT); x.alignment = C if i in (3, 4, 5, 6, 7) else H; s.column_dimensions[x.column_letter].width = w
s.row_dimensions[T].height = 32
def ligne(n, v):
    v[5] = f'=IF(OR($A{n}="",$D{n}="",$C{n}="Signé",$C{n}="Non merci",$E{n}>=3),"",WORKDAY($D{n}+INDEX(\'Réglages\'!$B$3:$B$5,$E{n}+1)-1,1,{FER}))'
    v[6] = f'=IF($A{n}="","",IF($C{n}="Signé","Client",IF($C{n}="Non merci","Ne plus appeler",IF($D{n}="","Premier appel",IF($E{n}>=3,"On arrête",IF($F{n}<=TODAY(),"Relancer","Attendre"))))))'
    for i, a in enumerate(v, 1):
        x = s.cell(n, i, a); x.font = F(size=10); x.border = bas; x.alignment = C if i in (3, 4, 5, 6, 7) else H
        if i in (3, 4, 5, 11): x.fill = fond(SAISIE)
        if i in (4, 6): x.number_format = 'dd/mm/yyyy'
    s.cell(n, 1).font = F(size=10, bold=True); s.cell(n, 7).font = F(size=10, bold=True)
ligne(X, ['Exemple : Toitures Martin', '01 99 00 00 00', 'Maquette envoyée', dt.date(2027, 1, 5), 1, None, None, 'Son adresse web affiche « Site en construction ».', 'Couvreur', 'Exemple (non compté)', 'Rappeler le matin, il est sur les toits l’après-midi'])
s.row_dimensions[X].height = 30
for i in range(1, 12): s.cell(X, i).font = F(size=10, italic=True, color=GRIS)
for k in range(len(P) + VIDES):
    p = P[k] if k < len(P) else None; n = D0 + k
    ligne(n, [p['nom'], p['tel'], 'À appeler', None, 0, None, None, p['pourquoi'], p['metier'], f"{p['ville']} ({p['cp'][:2]})", None] if p else [None] * 11)
    if p: s.cell(n, 2).hyperlink = 'tel:+33' + p['tel'].replace(' ', '')[1:]; s.row_dimensions[n].height = 30
v = DataValidation(type='list', formula1=f"'Réglages'!$A$10:$A${9 + len(STATUTS)}", allow_blank=True); v.add(f'C{X}:C{D1}')
q = DataValidation(type='whole', operator='between', formula1='0', formula2='3', allow_blank=True, showErrorMessage=True, error='Un nombre de 0 à 3'); q.add(f'E{X}:E{D1}')
j = DataValidation(type='date', operator='greaterThan', formula1='46000', allow_blank=True, showErrorMessage=True, error='Une date, par exemple 05/01/2027'); j.add(f'D{X}:D{D1}')
for z in (v, q, j): s.add_data_validation(z)
Z = f'A{D0}:K{D1}'
s.conditional_formatting.add(f'G{D0}:G{D1}', FormulaRule(formula=[f'$G{D0}="Relancer"'], fill=fond('F6B8A6')))
s.conditional_formatting.add(f'G{D0}:G{D1}', FormulaRule(formula=[f'$G{D0}="Client"'], fill=fond('BFE3C8')))
s.conditional_formatting.add(f'A{D0}:B{D1}', FormulaRule(formula=[f'$C{D0}="Non merci"'], font=Font(strike=True, color='9AA1A6')))
s.freeze_panes = f'B{X}'; s.auto_filter.ref = f'A{T}:K{D1}'

TXT = [('À envoyer juste après l’appel', None),
 ('Maquette envoyée', 'Bonjour, c’est [prénom], on vient de se parler. Voici la page d’accueil que j’ai préparée pour [entreprise] : [lien].\nRegardez-la sur votre téléphone, c’est là que vos clients la verront. Je vous rappelle [jour] à [heure].'),
 ('Les 3 relances, si pas de réponse', None),
 ('1re relance (3 jours)', 'Bonjour, c’est [prénom], pour la page de [entreprise]. Vous avez pu y jeter un œil ? S’il y a une chose à changer, dites-moi laquelle, je la corrige.'),
 ('2e relance (7 jours)', 'Bonjour, c’est [prénom]. J’ai regardé ce matin : [ce qui ne va pas sur son site]. La page que je vous ai faite est prête : [lien]. 300 € pour démarrer, 700 € quand elle vous plaît. On en parle 5 minutes [jour] ?'),
 ('3e relance (14 jours)', 'Bonjour, c’est [prénom]. Je ne vous embête plus après ce message. Si le site n’est pas le sujet du moment, répondez juste « non » et je vous raye de ma liste. Sinon je vous rappelle [jour].'),
 ('Ses 5 réponses les plus probables', None),
 ('« Combien ça coûte ? »', '1 000 €, tout compris : 300 € pour démarrer, 700 € quand il vous plaît.'),
 ('« J’ai déjà un site. »', 'Tapez votre adresse avec moi : chez moi, voilà ce qui s’affiche. Vos clients voient la même chose.'),
 ('« J’ai assez de travail. »', 'Tant mieux : un bon site vous laisse choisir les chantiers qui rapportent le plus.'),
 ('« C’est fait avec l’IA ? »', 'Oui, on s’en sert pour aller vite, et on relit tout. C’est pour ça que c’est 1 000 €.'),
 ('« Je vais réfléchir. »', 'Bien sûr. Je vous rappelle jeudi à 10 h ou vendredi à 14 h ?'),
 ('Les règles', None),
 ('N’envoie que du vrai', 'La maquette doit exister avant d’écrire « j’ai préparé ». Relis ce qui s’affiche sur son site le jour même.'),
 ('Dis qui tu es', 'Ton nom à chaque message, et une façon simple de dire non. Appelle le numéro de l’entreprise, jamais un particulier.'),
 ('Il dit non ?', 'Mets « Non merci » et laisse la ligne : c’est elle qui évite de le rappeler par erreur. La CNIL conseille de garder cette trace au moins 3 ans.\nSource : cnil.fr, « Questions-réponses sur les référentiels relatifs à la gestion des activités commerciales et des impayés », lu le 25/12/2026.')]
m['A1'] = 'Quoi dire, quoi écrire'; m['A1'].font = F(size=20, bold=True); m.row_dimensions[1].height = 34
m['A2'] = 'Remplace ce qui est entre crochets avant d’envoyer.'; m['A2'].font = F(color=GRIS, size=10); n = 4
for a, b in TXT:
    m.cell(n, 1, a).alignment = Alignment(vertical='top', wrap_text=True)
    if b is None:
        for c in (1, 2): m.cell(n, c).fill = fond(NUIT)
        m.cell(n, 1).font = F(bold=True, color='FFFFFF'); m.cell(n, 1).alignment = Alignment(vertical='center'); m.row_dimensions[n].height = 24
    else:
        m.cell(n, 1).font = F(bold=True); x = m.cell(n, 2, b); x.font = F(); x.alignment = Alignment(vertical='top', wrap_text=True)
        for c in (1, 2): m.cell(n, c).border = bas
        m.row_dimensions[n].height = 10 + 16 * sum(-(-len(l) // 88) for l in b.split('\n'))
    n += 1
m.column_dimensions['A'].width = 34; m.column_dimensions['B'].width = 88
for c, w in zip('ABC', (42, 12, 62)): r.column_dimensions[c].width = w
for f in wb: f.sheet_view.showGridLines = False; f.page_setup.orientation = 'landscape'; f.page_setup.fitToWidth = 1; f.page_setup.fitToHeight = 0; f.sheet_properties.pageSetUpPr.fitToPage = True
s.print_title_rows = f'{T}:{T}'; wb.save(sys.argv[2])
